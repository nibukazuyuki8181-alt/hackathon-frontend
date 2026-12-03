import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { approveNegotiation, changeAgreedPrice, declineNegotiation, getNegotiation, runJobs, type Negotiation } from '../api/negotiations'
import { AgentLoading, AgentStatus } from '../components/agent/Agent'
import { ProfileCard } from '../components/ProfileCard'
import { AppHeader, BottomAction, Empty, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import { useConversationFor } from '../lib/useConversationFor'
import { PhotoGallery } from '../components/PhotoGallery'
import { locale, texts } from '../texts'

const t = texts.review

/** 取引内容の確認。双方が承認すると取引が成立する。期限（3日）までに確認がそろわなければ不成立 */
export function ReviewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [n, setN] = useState<Negotiation | null>(null)
  // 金額がまとまったら、相手とのメッセージを開ける
  const conv = useConversationFor(n && (n.status === 'agreed' || n.status === 'completed') ? n.id : undefined)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // 出品者が金額を変える欄（null なら閉じている）
  const [newPrice, setNewPrice] = useState<string | null>(null)

  const load = useCallback(() => getNegotiation(Number(id)).then(setN, (e: unknown) => setError(e instanceof Error ? e.message : String(e))), [id])
  useEffect(() => {
    getNegotiation(Number(id)).then(setN, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [id])

  // 相手の確認を待っている間は数秒ごとに読み直す
  usePolling(
    async () => {
      await runJobs()
      await load()
    },
    5000,
    n?.status === 'agreed' && !!n.review?.my_approved,
  )
  useEffect(() => {
    if (n && n.status !== 'agreed') navigate(`/negotiations/${n.id}`, { replace: true })
  }, [n, navigate])

  if (error)
    return (
      <>
        <AppHeader title={t.title} back />
        <Empty>{error}</Empty>
      </>
    )
  if (!n || !n.review)
    return (
      <>
        <AppHeader title={t.title} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )
  const r = n.review

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      await load()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AppHeader title={t.title} back />
      <div style={{ padding: '24px var(--gutter) 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <AgentStatus state="agreed" label={r.my_approved ? t.waitingPartner : t.waiting} />
        <span style={{ fontSize: 10, letterSpacing: '0.24em', color: 'var(--color-text-sub)' }}>{n.role === 'seller' ? t.priceSeller : t.price}</span>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: 30, letterSpacing: '0.06em' }}>{n.agreed_price !== null && yen(n.agreed_price)}</span>
        {r.price_changed && (
          <p className={n.role === 'buyer' ? ui.warn : ui.note} style={{ margin: 0 }} role="status">
            {n.role === 'buyer' ? t.priceChangedBuyer : t.priceChangedSeller}
          </p>
        )}
        {n.role === 'seller' && newPrice === null && (
          <button
            type="button"
            className={ui.buttonOutline}
            style={{ width: 'auto', minHeight: 44, marginTop: 8, fontSize: 12 }}
            onClick={() => setNewPrice(String(n.agreed_price ?? ''))}
          >
            {t.changePrice}
          </button>
        )}
        {n.role === 'seller' && newPrice !== null && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', textAlign: 'left', marginTop: 8 }}>
            <label className={ui.field}>
              {t.newPrice}
              <span className={ui.priceBox}>
                ¥
                <input className={ui.input} inputMode="numeric" value={newPrice} onChange={(e) => setNewPrice(e.target.value.replace(/[^\d]/g, ''))} />
              </span>
            </label>
            <p className={ui.note} style={{ margin: 0 }}>
              {t.changePriceNote}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
              <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => setNewPrice(null)}>
                {t.cancel}
              </button>
              <button
                type="button"
                className={ui.button}
                disabled={busy || !newPrice}
                onClick={() => {
                  const p = Number(newPrice)
                  if (!window.confirm(t.changePriceConfirm(yen(p)))) return
                  void act(async () => {
                    await changeAgreedPrice(n.id, p)
                    setNewPrice(null)
                  })
                }}
              >
                {t.changePriceSubmit}
              </button>
            </div>
          </div>
        )}
        {n.redo_available && !r.my_approved && (
          <Link to={`/negotiations/${n.id}/redo`} className={ui.buttonOutline} style={{ width: 'auto', minHeight: 44, marginTop: 8, fontSize: 12 }}>
            {t.redo}
          </Link>
        )}
        {n.expires_at && (
          <span className={ui.note}>
            {texts.negotiation.deadline(new Date(n.expires_at).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}
          </span>
        )}
      </div>

      <PhotoGallery images={r.images} />
      <Row label={<span style={{ fontFamily: 'var(--font-serif)' }}>{n.item.name}</span>} />
      <Row label={texts.sell.condition} value={texts.conditions[r.condition]} />
      {r.attributes
        .filter((a) => a.value)
        .map((a) => (
          <Row key={a.key} label={texts.attributes[a.key] ?? a.key} value={a.value} />
        ))}
      <Row label={texts.shipping.method} value={texts.shipping.methods[r.shipping_method] ?? ''} />
      <Row label={texts.trade.shippingPayer} value={texts.shipping.payers[r.shipping_payer] ?? ''} />

      {r.unconfirmed.length > 0 && (
        <>
          <SectionBand>{t.caution}</SectionBand>
          <p className={ui.warn} style={{ padding: '0 var(--gutter)' }}>
            {r.unconfirmed.map((k) => texts.attributes[k] ?? k).join('、')}
          </p>
          <p className={ui.note} style={{ padding: '8px var(--gutter) 0' }}>
            {t.cautionNote}
          </p>
        </>
      )}

      <SectionBand>{t.partner(n.role)}</SectionBand>
      <ProfileCard profile={r.partner} caption={t.partner(n.role)} />
      {conv && conv.stage !== 'closed' && (
        <>
          <Row label={texts.messages.toPartner} to={`/messages/${conv.id}`} />
          <p className={ui.note} style={{ padding: '8px var(--gutter) 0' }}>
            {texts.messages.reviewingNote}
          </p>
        </>
      )}
      <div style={{ height: 24 }} />

      <BottomAction>
        {error && (
          <p className={ui.error} style={{ marginBottom: 8 }}>
            {error}
          </p>
        )}
        {r.my_approved ? (
          <p className={ui.note} style={{ textAlign: 'center' }} role="status">
            {t.approved}{texts.common.gap}{t.waitingPartner}
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
            <button
              type="button"
              className={ui.buttonOutline}
              disabled={busy}
              onClick={() => window.confirm(t.declineConfirm) && void act(() => declineNegotiation(n.id))}
            >
              {t.decline}
            </button>
            <button type="button" className={ui.button} disabled={busy} onClick={() => void act(() => approveNegotiation(n.id))}>
              {n.role === 'buyer' ? t.approveBuy : t.approveSell}
            </button>
          </div>
        )}
      </BottomAction>
    </>
  )
}
