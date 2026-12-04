import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { getConversation, listMessages, sendMessage, type ChatMessage } from '../api/conversations'
import { AgentLoading } from '../components/agent/Agent'
import { Composer } from '../components/Chat'
import chat from '../components/chat.module.css'
import { ReportProblem } from '../components/ReportProblem'
import { AppHeader, ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { mergeMessages, nextCursor } from '../lib/chatMessages'
import { chatTime } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import { useResource } from '../lib/useResource'
import { texts } from '../texts'
import styles from './ChatPage.module.css'

const t = texts.messages

/** メッセージ（当事者の2人だけ）。会話が変わったら、前の会話の状態を持ちこさないように作り直す */
export function ChatPage() {
  const { id } = useParams()
  return <Thread key={id} cid={Number(id)} />
}

function Thread({ cid }: { cid: number }) {
  const conv = useResource(() => getConversation(cid), [cid])
  const [msgs, setMsgs] = useState<ChatMessage[]>([])
  // 最初の読み込み: null は読み込み中、'' は読めた、文があれば失敗
  const [loadError, setLoadError] = useState<string | null>(null)
  const [pollError, setPollError] = useState('')
  const [blocked, setBlocked] = useState('')
  const [sendError, setSendError] = useState('')
  // 「これより後」を取りにいく位置。サーバーから読んだ分だけで進める（送った分では進めない）
  const cursor = useRef(0)
  const bottom = useRef<HTMLDivElement>(null)

  const fetchNew = async () => {
    const fetched = await listMessages(cid, cursor.current)
    cursor.current = nextCursor(cursor.current, fetched)
    setMsgs((prev) => mergeMessages(prev, fetched))
  }
  const loadFirst = () =>
    fetchNew().then(
      () => setLoadError(''),
      (e: unknown) => setLoadError(errorMessage(e)),
    )
  useEffect(() => {
    void loadFirst()
    // 開いたときに1回だけ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const retryFirst = () => {
    setLoadError(null)
    void loadFirst()
  }

  // 数秒ごとに新しいメッセージを読む。失敗は画面の中に小さく出し、次に成功したら消す
  usePolling(
    () =>
      fetchNew().then(
        () => setPollError(''),
        (e: unknown) => setPollError(errorMessage(e)),
      ),
    4000,
    loadError === '',
  )

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [msgs.length])

  const send = async (body: string) => {
    setBlocked('')
    setSendError('')
    try {
      const sent = await sendMessage(cid, body)
      setMsgs((prev) => mergeMessages(prev, [sent]))
      return true
    } catch (e) {
      // 連絡先の交換・アプリの外での支払いを含む文は送れない。書いた文は残す
      if (e instanceof ApiError && e.code === 'message_blocked') setBlocked(t.blocked[String(e.data.reason)] ?? e.message)
      else setSendError(errorMessage(e))
      return false
    }
  }

  const c = conv.data
  if (!c)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo="/agent" />
        {conv.error ? <ErrorState message={conv.error} onRetry={() => void conv.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  return (
    <div className={ui.page}>
      <AppHeader
        title={c.item.name}
        sub={t.stage[c.stage] ?? ''}
        align="start"
        back
        backTo="/agent"
        right={
          <Link to={`/negotiations/${c.negotiation_id}`} className={styles.detail}>
            {t.detail}
          </Link>
        }
      />
      {pollError && <InlineNotice message={pollError} />}
      <ol className={styles.list}>
        {loadError === null && <li className={styles.system}>{texts.common.loading}</li>}
        {loadError && (
          <li>
            <InlineNotice message={loadError} onRetry={retryFirst} />
          </li>
        )}
        {loadError === '' && msgs.length === 0 && <li className={styles.system}>{t.none}</li>}
        {msgs.map((m) => (
          <li key={m.id} className={styles.msg} data-mine={m.mine}>
            <div className={styles.bubble}>{m.body}</div>
            <time className={styles.time} dateTime={m.created_at}>
              {chatTime(m.created_at)}
            </time>
          </li>
        ))}
        <li aria-hidden="true">
          <div ref={bottom} />
        </li>
      </ol>
      <div className={styles.report}>
        <ReportProblem targetType="conversation" targetId={c.id} />
      </div>
      {c.stage === 'closed' ? (
        <p className={ui.note} style={{ padding: '16px var(--gutter) 28px', textAlign: 'center', borderTop: '1px solid var(--color-line)' }} role="status">
          {t.closed}
        </p>
      ) : (
        <Composer
          placeholder={t.placeholder}
          label={t.label}
          onSend={send}
          above={
            (blocked || sendError) && (
              <p className={chat.composerAlert} role="alert">
                {blocked || sendError}
              </p>
            )
          }
          below={<p className={chat.composerNote}>{t.rule}</p>}
        />
      )}
    </div>
  )
}
