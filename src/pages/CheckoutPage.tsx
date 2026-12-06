import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { ApiError, errorMessage } from '../api/client'
import { approveNegotiation, getNegotiation, type Negotiation } from '../api/negotiations'
import { getAddress, getPayment } from '../api/trade'
import { AgentLoading } from '../components/agent/Agent'
import { AlertIcon } from '../components/icons'
import { Alert, AppHeader, BottomAction, ErrorState, InlineNotice, Row, Thumb } from '../components/ui'
import ui from '../components/ui.module.css'
import { candidateLink, checkoutLink } from '../lib/agentLinks'
import { yen } from '../lib/format'
import { tr } from '../lib/tr'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const p = texts.purchase

type Problem = { kind: 'priceChanged'; from: number } | { kind: 'address' } | { kind: 'payment' } | { kind: 'payFailed'; message: string } | null

/**
 * 購入手続き（商品の詳細の「購入手続きへ」から来る）。支払う金額・お届け先・支払い方法を確かめて、購入する。
 * 押すと、見ていた金額（expected_price）で支払いが確定し、購入が決まる。
 * もう購入できない状態（売り切れ・期限切れ・取り消し）なら、商品の詳細の画面に戻して、そこで状況を出す。
 */
export function CheckoutPage() {
  const { id } = useParams()
  const nid = Number(id)
  const [params] = useSearchParams()
  const res = useResource(() => getNegotiation(nid), [nid])
  const n = res.data
  const intentId = n?.intent_id ?? (Number(params.get('intent')) || null)
  const detail = intentId ? candidateLink(nid, intentId) : `/negotiations/${nid}`

  if (!n)
    return (
      <div className={ui.page}>
        <AppHeader title={p.title} back backTo={detail} />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )
  if (n.status !== 'agreed' || n.role !== 'buyer' || !n.review) return <Navigate to={detail} replace />
  return <Checkout n={n} detail={detail} here={intentId ? checkoutLink(nid, intentId) : `/negotiations/${nid}/checkout`} reload={res.reload} refreshError={res.refreshError} />
}

function Checkout({ n, detail, here, reload, refreshError }: { n: Negotiation; detail: string; here: string; reload: () => Promise<void>; refreshError: string }) {
  const navigate = useNavigate()
  const agent = useAgent()
  const address = useResource(getAddress, [])
  const payment = useResource(getPayment, [])
  const [problem, setProblem] = useState<Problem>(null)
  const { busy, error, run } = useAction()
  const price = n.agreed_price ?? 0
  const a = address.data?.address
  const hasAddress = !!a
  const hasPayment = !!payment.data?.method
  // 住所・支払い方法の登録から、この画面に戻る
  const back = encodeURIComponent(here)

  const buy = async () => {
    setProblem(null)
    // 手元で分かる不足は、送る前に知らせる（サーバーも同じことを確かめる）
    if (address.data && !hasAddress) return setProblem({ kind: 'address' })
    if (payment.data && !hasPayment) return setProblem({ kind: 'payment' })
    const expected = price
    let orderId = 0
    const ok = await run(
      async () => {
        orderId = (await approveNegotiation(n.id, expected)).order_id
      },
      (e) => {
        const code = e instanceof ApiError ? e.code : ''
        if (code === 'already_sold') {
          // ほかの人が先に購入した（買えるのは、いちばん早く購入した人）。支払いはされていない。商品の詳細の画面で、売り切れを知らせる
          void agent.reload()
          navigate(detail, { replace: true, state: { soldOut: true } })
          return true
        }
        if (code === 'price_changed') {
          // 読み込み直して、新しい金額を見せる。支払いはまだされていない
          setProblem({ kind: 'priceChanged', from: expected })
          void reload()
          return true
        }
        if (code === 'address_required') return setProblem({ kind: 'address' }), true
        if (code === 'payment_required') return setProblem({ kind: 'payment' }), true
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
          // 期限切れ・取り消し（not_agreed）などは、読み込み直すと商品の詳細の画面に戻り、そこで状況を出す
          void reload()
          void agent.reload()
          return false
        }
        setProblem({ kind: 'payFailed', message: errorMessage(e) })
        return true
      },
    )
    if (ok) {
      void agent.reload()
      navigate(`/orders/${orderId}/done`, { replace: true })
    }
  }

  const waitingNewPrice = problem?.kind === 'priceChanged'

  return (
    <div className={ui.page}>
      <AppHeader title={p.title} back backTo={detail} />
      {refreshError && <InlineNotice message={refreshError} onRetry={() => void reload()} />}

      <section className={ui.itemHead}>
        <Thumb url={n.item.image_url} large />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={ui.itemHeadName}>{n.item.name}</div>
        </div>
      </section>

      <section className={ui.section} style={{ paddingTop: 20 }}>
        <div className={ui.card} style={{ padding: 18 }}>
          <div className={ui.tableRow} style={{ padding: 0, border: 'none' }}>
            <span className={ui.tableKey} style={{ fontSize: 14 }}>
              {p.pay}
            </span>
            <span className={ui.price}>{yen(price)}</span>
          </div>
          <div className={ui.fieldHint} style={{ textAlign: 'right', marginTop: -8 }}>
            {n.review?.shipping_payer === 'buyer' ? p.shippingBuyer : p.shippingIncluded}
          </div>
          <p className={ui.note} style={{ margin: '12px 0 0' }}>
            {p.escrow}
          </p>
        </div>

        {problem?.kind === 'priceChanged' && (
          <Alert title={p.priceChanged.title}>
            <span style={{ color: 'var(--color-text)' }}>
              {p.priceChanged.from} <s style={{ color: 'var(--color-text-faint)' }}>{yen(problem.from)}</s> → {p.priceChanged.to} <strong style={{ display: 'inline', color: 'inherit', fontWeight: 700 }}>{yen(price)}</strong>
            </span>
            <span>{p.priceChanged.note}</span>
            <button type="button" className={ui.buttonCard} onClick={() => setProblem(null)}>
              {p.priceChanged.ok}
            </button>
          </Alert>
        )}
        {problem?.kind === 'address' && (
          <div className={ui.card} role="alert">
            <span style={{ fontSize: 14 }}>{p.needAddress.body}</span>
            <Link to={`/mypage/address?return=${back}`} className={ui.buttonCard}>
              {p.needAddress.action}
            </Link>
          </div>
        )}
        {problem?.kind === 'payment' && (
          <div className={ui.card} role="alert">
            <span style={{ fontSize: 14 }}>{p.needPayment.body}</span>
            <Link to={`/mypage/payment?return=${back}`} className={ui.buttonCard}>
              {p.needPayment.action}
            </Link>
          </div>
        )}
        {problem?.kind === 'payFailed' && (
          <Alert title={p.payFailed.title}>
            <span>{p.payFailed.body}</span>
            <span>{problem.message}</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' }}>
              <button type="button" className={ui.buttonCard} style={{ flex: 1 }} disabled={busy} onClick={() => void buy()}>
                {p.payFailed.retry}
              </button>
              <Link to={`/mypage/payment?return=${back}`} className={ui.buttonSmall} style={{ flex: 1 }}>
                {p.payFailed.change}
              </Link>
            </div>
          </Alert>
        )}
      </section>

      <Row
        label={<span className={ui.rowSub}>{p.shipTo}</span>}
        value={<span style={{ color: 'var(--color-text)' }}>{a ? `${tr(a.prefecture)}${a.city}${a.street}` : address.loading ? '…' : p.notSet}</span>}
        to={`/mypage/address?return=${back}`}
      />
      <Row
        label={<span className={ui.rowSub}>{p.payment}</span>}
        value={<span style={{ color: 'var(--color-text)' }}>{payment.data?.method ? tr(payment.data.label) : payment.loading ? '…' : p.notSet}</span>}
        to={`/mypage/payment?return=${back}`}
      />

      <BottomAction>
        {error && (
          <p className={ui.error} role="alert">
            {error}
          </p>
        )}
        <div
          role="note"
          style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 12, border: '1px solid var(--color-outline)', background: 'var(--color-surface-low)', fontSize: 13, lineHeight: 1.6, textAlign: 'left' }}
        >
          <span aria-hidden="true" style={{ flex: 'none', marginTop: 2, display: 'flex' }}>
            <AlertIcon />
          </span>
          <span>
            <strong style={{ fontWeight: 700 }}>{p.demoNote.title}</strong>
            <span style={{ color: 'var(--color-text-soft)' }}>{p.demoNote.body}</span>
          </span>
        </div>
        <button type="button" className={ui.button} style={{ minHeight: 54, fontSize: 16, fontWeight: 600 }} disabled={busy || waitingNewPrice} onClick={() => void buy()}>
          {busy ? p.buying : p.buy(yen(price))}
        </button>
        <p className={ui.fieldHint} style={{ margin: 0, textAlign: 'center' }}>
          {p.buyNote}
        </p>
      </BottomAction>
    </div>
  )
}
