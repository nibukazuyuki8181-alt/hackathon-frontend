import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { ApiError } from '../api/client'
import { getConversation, listMessages, sendMessage, type ChatMessage, type Conversation } from '../api/conversations'
import { AppHeader, BottomAction, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { usePolling } from '../lib/usePolling'
import { locale, texts } from '../texts'
import { tr } from '../lib/tr'

const t = texts.messages

/** メッセージ（当事者の2人だけ）。数秒ごとに新しいメッセージを読み込む */
export function ChatPage() {
  const { id } = useParams()
  const cid = Number(id)
  const [conv, setConv] = useState<Conversation | null>(null)
  const [msgs, setMsgs] = useState<ChatMessage[]>([])
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)
  const lastId = useRef(0)

  const append = (ms: ChatMessage[]) => {
    const fresh = ms.filter((m) => m.id > lastId.current)
    if (fresh.length === 0) return
    lastId.current = fresh[fresh.length - 1].id
    setMsgs((p) => [...p, ...fresh])
  }

  useEffect(() => {
    getConversation(cid).then(setConv, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
    listMessages(cid).then(append, () => {})
  }, [cid])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [msgs.length])

  usePolling(() => listMessages(cid, lastId.current).then(append), 4000, !!conv)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    setBusy(true)
    setError('')
    try {
      append([await sendMessage(cid, body)])
      setBody('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }

  if (error && !conv)
    return (
      <>
        <AppHeader title={t.title} back />
        <Empty>{error}</Empty>
      </>
    )

  return (
    <form onSubmit={send}>
      <AppHeader title={conv ? tr(conv.partner_name) : t.title} back />
      {conv && (
        <p className={ui.note} style={{ padding: '16px var(--gutter) 0', textAlign: 'center' }}>
          {conv.item.name}{texts.common.gap}{t.stage[conv.stage]}
        </p>
      )}
      <ol style={{ listStyle: 'none', margin: 0, padding: '16px var(--gutter) 24px', display: 'flex', flexDirection: 'column', gap: 12, minHeight: '50vh' }}>
        {msgs.length === 0 && <li className={ui.note} style={{ textAlign: 'center' }}>{t.none}</li>}
        {msgs.map((m) => (
          <li key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: m.mine ? 'flex-end' : 'flex-start', gap: 4 }}>
            <span
              style={{
                maxWidth: '80%',
                padding: '10px 14px',
                border: '1px solid var(--color-line-strong)',
                background: m.mine ? 'var(--color-primary)' : 'var(--color-surface)',
                color: m.mine ? 'var(--color-on-primary)' : 'var(--color-text)',
                fontSize: 13,
                lineHeight: 1.8,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {m.body}
            </span>
            <span style={{ fontSize: 9, color: 'var(--color-text-faint)' }}>
              {new Date(m.created_at).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </span>
          </li>
        ))}
        <div ref={bottom} />
      </ol>
      <BottomAction>
        {error && (
          <p className={ui.error} style={{ marginBottom: 8 }}>
            {error}
          </p>
        )}
        {conv?.stage === 'closed' ? (
          <p className={ui.note} style={{ textAlign: 'center' }} role="status">
            {t.closed}
          </p>
        ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <textarea
            className={ui.textarea}
            aria-label={t.placeholder}
            placeholder={t.placeholder}
            value={body}
            maxLength={1000}
            rows={1}
            style={{ flex: 1, minHeight: 48 }}
            onChange={(e) => setBody(e.target.value)}
          />
          <button className={ui.button} style={{ width: 'auto' }} disabled={busy || !body.trim()}>
            {t.send}
          </button>
        </div>
        )}
      </BottomAction>
    </form>
  )
}
