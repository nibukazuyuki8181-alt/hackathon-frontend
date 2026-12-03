import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getNegotiation, runJobs, type Negotiation } from '../api/negotiations'
import { AgentApproach, AgentLoading, AgentPath } from '../components/agent/Agent'
import { AppHeader, BottomAction, Empty, Row } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import { useConversationFor } from '../lib/useConversationFor'
import { PhotoGallery } from '../components/PhotoGallery'
import { locale, texts } from '../texts'

const t = texts.negotiation

/** 交渉の経過（当事者の2人だけが見られる）。進行中は数秒ごとに更新する */
export function NegotiationPage() {
  const { id } = useParams()
  const [n, setN] = useState<Negotiation | null>(null)
  // 金額がまとまったら、相手とのメッセージを開ける
  const conv = useConversationFor(n && (n.status === 'agreed' || n.status === 'completed') ? n.id : undefined)
  const [error, setError] = useState('')

  const load = useCallback(
    () => getNegotiation(Number(id)).then(setN, (e: unknown) => setError(e instanceof Error ? e.message : String(e))),
    [id],
  )

  useEffect(() => {
    getNegotiation(Number(id)).then(setN, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [id])

  // 進行中は、裏の処理を少し進めてから読み直す（アプリを閉じていても1分ごとに進む）
  usePolling(
    async () => {
      await runJobs()
      await load()
    },
    4000,
    n?.status === 'running',
  )

  if (error)
    return (
      <>
        <AppHeader title={t.title} back />
        <Empty>{error}</Empty>
      </>
    )
  if (!n)
    return (
      <>
        <AppHeader title={t.title} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )

  const offers = n.messages.filter((m) => m.price !== null).length
  const agreed = n.status === 'agreed' || n.status === 'completed'
  const ended = n.status === 'failed' || n.status === 'expired'
  const progress = agreed ? 1 : Math.min(0.85, offers / (n.max_rounds * 2))

  return (
    <>
      <AppHeader title={t.title} back />
      <Link
        to={n.role === 'seller' ? `/items/${n.item.id}` : '/intents'}
        style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '24px var(--gutter) 8px', color: 'var(--color-text)', textDecoration: 'none' }}
      >
        {n.item.image_url && <img className={ui.thumb} src={n.item.image_url} alt="" />}
        <span style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 14, letterSpacing: '0.06em' }}>{n.item.name}</span>
          <span style={{ fontSize: 11, letterSpacing: '0.12em', color: 'var(--color-text-sub)' }}>
            {n.role === 'seller' ? t.yourItem : t.yourIntent}{texts.common.gap}{t.round(n.round, n.max_rounds)}
          </span>
        </span>
      </Link>
      {n.role === 'buyer' && n.images && n.images.length > 0 && <PhotoGallery images={n.images} />}

      <div style={{ padding: '24px var(--gutter) 8px', display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'center' }}>
        {ended ? <AgentPath mode="back" label={t.status[n.status]} /> : <AgentApproach progress={progress} agreed={agreed} label={t.approach} />}
        {agreed && n.agreed_price !== null ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 10, letterSpacing: '0.4em', color: 'var(--color-text-sub)' }}>
              {n.status === 'completed' ? texts.review.completedLead : t.agreedLead}
            </span>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 28, letterSpacing: '0.06em' }}>{yen(n.agreed_price)}</span>
            {n.expires_at && n.status === 'agreed' && (
              <span className={ui.note}>{t.deadline(new Date(n.expires_at).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</span>
            )}
          </div>
        ) : (
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, letterSpacing: '0.12em' }} role="status">
            {t.status[n.status]}
          </span>
        )}
      </div>

      <ol style={{ listStyle: 'none', margin: 0, padding: '16px var(--gutter) 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {n.messages.map((m, i) => (
          <li key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.mine ? 'flex-end' : 'flex-start', gap: 6 }}>
            <span style={{ fontSize: 9, letterSpacing: '0.16em', color: 'var(--color-text-faint)' }}>
              {m.mine ? t.you : t.other}{texts.common.gap}{t.actions[m.action]}
            </span>
            <span
              style={{
                maxWidth: '80%',
                padding: '12px 16px',
                border: '1px solid var(--color-line-strong)',
                background: m.mine ? 'var(--color-primary)' : 'var(--color-surface)',
                color: m.mine ? 'var(--color-on-primary)' : 'var(--color-text)',
                fontSize: 12,
                lineHeight: 1.9,
                letterSpacing: '0.04em',
              }}
            >
              {m.message}
              {m.price !== null && (
                <span style={{ display: 'block', marginTop: 4, fontFamily: 'var(--font-serif)', fontSize: 16 }}>{yen(m.price)}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {conv && <Row label={texts.messages.toPartner} to={`/messages/${conv.id}`} />}
      {n.status === 'agreed' && (
        <BottomAction>
          <Link to={`/negotiations/${n.id}/review`} className={ui.button}>
            {n.review?.my_approved ? texts.review.waitingPartner : texts.review.open}
          </Link>
        </BottomAction>
      )}
      {n.status === 'completed' && (
        <BottomAction>
          <Link to="/orders" className={ui.buttonOutline}>
            {texts.review.toOrders}
          </Link>
        </BottomAction>
      )}
    </>
  )
}
