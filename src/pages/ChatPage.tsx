import { useEffect, useReducer, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { getConversation, listMessages, sendMessage, suggestReplies, type ChatMessage } from '../api/conversations'
import { AgentLoading } from '../components/agent/Agent'
import { Avatar } from '../components/Avatar'
import { Composer, Thinking } from '../components/Chat'
import chat from '../components/chat.module.css'
import { CloseIcon } from '../components/icons'
import { ReportProblem } from '../components/ReportProblem'
import { AppHeader, ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { roleTab } from '../lib/agentLinks'
import { mergeMessages, nextCursor } from '../lib/chatMessages'
import { chatTime, yen } from '../lib/format'
import { partnerOf, partnerPath } from '../lib/partner'
import { assistReducer, initialAssist, MESSAGE_MAX } from '../lib/replyAssist'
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
  // 返信アシスト（AI の文案）。文案を押すと入力欄に入れるだけで、送るのは本人
  const [assist, dispatchAssist] = useReducer(assistReducer, initialAssist)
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
      // 送ったあとは、前の文案はもう合わないので閉じる
      dispatchAssist({ type: 'close' })
      return true
    } catch (e) {
      // 連絡先の交換・アプリの外での支払いを含む文は送れない。書いた文は残す
      if (e instanceof ApiError && e.code === 'message_blocked') setBlocked(t.blocked[String(e.data.reason)] ?? e.message)
      else setSendError(errorMessage(e))
      return false
    }
  }

  const askAssist = async () => {
    const request = assistReducer(assist, { type: 'ask' }).request
    dispatchAssist({ type: 'ask' })
    if (request === assist.request) return
    try {
      dispatchAssist({ type: 'answered', request, suggestions: await suggestReplies(cid) })
    } catch (e) {
      dispatchAssist({ type: 'failed', request, message: errorMessage(e) })
    }
  }

  const c = conv.data
  if (!c)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo={roleTab()} />
        {conv.error ? <ErrorState message={conv.error} onRetry={() => void conv.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const partner = partnerOf(c, t.partnerFallback)
  return (
    <div className={ui.page}>
      <AppHeader
        title={t.partnerName(partner.name)}
        sub={[c.item.name, c.price ? yen(c.price) : '', t.stage[c.stage] ?? ''].filter(Boolean).join(texts.common.sep)}
        align="start"
        titleLink={{ to: partnerPath(c.id), label: t.toProfile(partner.name), before: <Avatar url={partner.avatarUrl} size={36} name={partner.name} /> }}
        back
        backTo={roleTab(c.role)}
        right={
          // 出品者は、売れるまで交渉の中身（金額）を見られないので、入口を出さない
          (c.role === 'buyer' || c.stage === 'ordered') && (
            <Link to={`/negotiations/${c.negotiation_id}`} className={styles.detail}>
              {t.detail}
            </Link>
          )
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
          // 文案を押したら、入力欄を作り直して、その文を初めの文として入れる（書きかけの文は置き換わる）
          key={assist.draft.n}
          initialText={assist.draft.text}
          autoFocus={assist.draft.n > 0}
          maxLength={MESSAGE_MAX}
          placeholder={t.placeholder}
          label={t.label}
          onSend={send}
          above={
            <>
              {(blocked || sendError) && (
                <p className={chat.composerAlert} role="alert">
                  {blocked || sendError}
                </p>
              )}
              {assist.error && (
                <p className={chat.composerAlert} role="alert">
                  {assist.error}
                </p>
              )}
              {assist.status === 'closed' && (
                <div className={styles.assistBar}>
                  <button type="button" className={styles.assistButton} onClick={() => void askAssist()}>
                    {t.assist.button}
                  </button>
                </div>
              )}
              {assist.status === 'loading' && (
                <div className={styles.assistBar}>
                  <Thinking>{t.assist.thinking}</Thinking>
                </div>
              )}
              {assist.status === 'open' && (
                <section className={styles.assist} aria-label={t.assist.title}>
                  <div className={styles.assistHead}>
                    <p className={styles.assistNote}>{t.assist.note}</p>
                    <button type="button" className={ui.iconButton} aria-label={t.assist.close} onClick={() => dispatchAssist({ type: 'close' })}>
                      <CloseIcon />
                    </button>
                  </div>
                  <ul className={styles.assistList}>
                    {assist.suggestions.map((s) => (
                      <li key={s}>
                        <button type="button" className={styles.suggestion} aria-pressed={assist.draft.text === s} onClick={() => dispatchAssist({ type: 'pick', text: s })}>
                          {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className={styles.assistHint}>{t.assist.pickHint}</p>
                </section>
              )}
            </>
          }
          below={<p className={chat.composerNote}>{t.rule}</p>}
        />
      )}
    </div>
  )
}
