import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { ApiError, errorMessage } from '../api/client'
import { listConversations } from '../api/conversations'
import { approveNegotiation, declineNegotiation, getNegotiation, listMyOrders, runJobs, type Negotiation } from '../api/negotiations'
import { getAddress, getPayment } from '../api/trade'
import { AgentCircle, AgentLoading } from '../components/agent/Agent'
import { PhotoGallery } from '../components/PhotoGallery'
import { ReportProblem } from '../components/ReportProblem'
import { PartnerBio, PartnerRatings } from '../components/Stars'
import { Alert, AppHeader, BottomAction, ErrorState, InlineNotice, Row } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { roleTab } from '../lib/agentLinks'
import { dateTime, yen } from '../lib/format'
import { tr } from '../lib/tr'
import { usePolling } from '../lib/usePolling'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.negotiation
const p = texts.purchase

/**
 * 金額の相談の画面。状態で中身が変わる。
 * - まとまった（agreed）・自分が購入者: 購入の確認
 * - 相談中・購入者の手続き待ち・まとまらなかった・期限切れ: いまの状況だけ（経過の一覧は出さない）
 * 全面のエラーは最初の読み込みだけ。読めたあとの失敗は画面の中に出し、次に成功したら消える。
 */
export function NegotiationPage() {
  const { id } = useParams()
  const nid = Number(id)
  const navigate = useNavigate()
  const res = useResource(() => getNegotiation(nid), [nid])
  const n = res.data
  const waiting = n?.status === 'running' || (n?.status === 'agreed' && n.role === 'seller')
  // 相談中・相手の手続き待ちの間だけ、数秒ごとに読み直す（裏の処理も少し進める）
  usePolling(
    () => {
      void runJobs().catch(() => {})
      return res.reload()
    },
    6000,
    waiting,
  )

  // 取引が決まっていたら、取引の画面へ
  const completed = n?.status === 'completed'
  useEffect(() => {
    if (!completed) return
    let alive = true
    listMyOrders().then(
      (orders) => {
        const o = orders.find((x) => x.negotiation_id === nid)
        if (alive && o) navigate(`/orders/${o.id}`, { replace: true })
      },
      () => {},
    )
    return () => {
      alive = false
    }
  }, [completed, nid, navigate])

  if (!n)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo={roleTab()} />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  if (n.status === 'agreed' && n.role === 'buyer' && n.review)
    return <Purchase n={n} reload={res.reload} refreshError={res.refreshError} />

  const state =
    n.status === 'running'
      ? { title: t.running.title, body: `${t.round(n.round, n.max_rounds)}${texts.common.gap}${t.running.body}` }
      : n.status === 'agreed'
        ? { title: `${t.waitingBuyer.title}${texts.common.gap}${n.agreed_price != null ? yen(n.agreed_price) : ''}`, body: t.waitingBuyer.body }
        : n.status === 'completed'
          ? { title: t.completed.title, body: '' }
          : n.status === 'failed'
            ? { title: t.failed.title, body: n.role === 'seller' ? t.failed.sell : t.failed.buy }
            : n.role === 'buyer'
              ? t.gone
              : t.goneSeller

  return (
    <div className={ui.page}>
      <AppHeader title={n.item.name || t.title} back backTo={roleTab(n.role)} />
      {res.refreshError && waiting && <InlineNotice message={res.refreshError} onRetry={() => void res.reload()} />}
      <div className={ui.state} role="status">
        {waiting && <AgentCircle size={72} blink />}
        <h2 className={ui.stateTitle}>{state.title}</h2>
        {state.body && <p className={ui.stateBody}>{state.body}</p>}
        <div className={ui.stateActions}>
          <Link to={roleTab(n.role)} className={ui.buttonOutline}>
            {t.toTab[n.role]}
          </Link>
        </div>
      </div>
    </div>
  )
}

type Problem = { kind: 'priceChanged'; from: number } | { kind: 'address' } | { kind: 'payment' } | { kind: 'payFailed'; message: string } | null

/** 購入の確認。押すと、見ていた金額（expected_price）で支払いが確定し、購入が決まる */
function Purchase({ n, reload, refreshError }: { n: Negotiation; reload: () => Promise<void>; refreshError: string }) {
  const navigate = useNavigate()
  const agent = useAgent()
  const here = `/negotiations/${n.id}`
  const address = useResource(getAddress, [])
  const payment = useResource(getPayment, [])
  const conv = useResource(async () => (await listConversations()).find((c) => c.negotiation_id === n.id) ?? null, [n.id])
  const [problem, setProblem] = useState<Problem>(null)
  const { busy, error, setError, run } = useAction()
  const [confirm, dialog] = useConfirm()
  const r = n.review
  const price = n.agreed_price ?? 0
  if (!r) return null

  const a = address.data?.address
  const hasAddress = !!a
  const hasPayment = !!payment.data?.method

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
        if (code === 'price_changed') {
          // 読み込み直して、新しい金額を見せる。支払いはまだされていない
          setProblem({ kind: 'priceChanged', from: expected })
          void reload()
          return true
        }
        if (code === 'address_required') return setProblem({ kind: 'address' }), true
        if (code === 'payment_required') return setProblem({ kind: 'payment' }), true
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
          // 売り切れ・期限切れなどは、読み込み直すと状況の表示に変わる
          void reload()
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

  const decline = async () => {
    if (!(await confirm(p.declineConfirm, { ok: p.decline }))) return
    const ok = await run(() => declineNegotiation(n.id))
    if (ok) {
      void agent.reload()
      navigate(roleTab(n.role), { replace: true })
    }
  }

  const unconfirmed = r.unconfirmed.map((k) => texts.attributes[k] ?? k).join(texts.common.listSep)
  const waitingNewPrice = problem?.kind === 'priceChanged'

  return (
    <div className={ui.page}>
      <AppHeader title={p.title} back backTo={roleTab(n.role)} />
      {refreshError && <InlineNotice message={refreshError} onRetry={() => void reload()} />}

      <section className={ui.section} style={{ gap: 0 }}>
        <PhotoGallery images={r.images} />
        <h2 style={{ margin: '16px 0 0', fontSize: 19, fontWeight: 700, lineHeight: 1.5 }}>{n.item.name}</h2>
        <p className={ui.note} style={{ marginTop: 4 }}>
          {texts.conditions[r.condition]}
        </p>
      </section>

      <section className={ui.section} style={{ paddingTop: 4 }}>
        <div className={ui.card} style={{ padding: 18 }}>
          <div className={ui.tableRow} style={{ padding: 0, border: 'none' }}>
            <span className={ui.tableKey} style={{ fontSize: 14 }}>
              {p.pay}
            </span>
            <span className={ui.price}>{yen(price)}</span>
          </div>
          <div className={ui.fieldHint} style={{ textAlign: 'right', marginTop: -8 }}>
            {r.shipping_payer === 'buyer' ? p.shippingBuyer : p.shippingIncluded}
          </div>
          {n.redo_available && (
            <Link to={`${here}/redo`} className={ui.buttonSmall}>
              {p.redo}
            </Link>
          )}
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
            <Link to={`/mypage/address?return=${encodeURIComponent(here)}`} className={ui.buttonCard}>
              {p.needAddress.action}
            </Link>
          </div>
        )}
        {problem?.kind === 'payment' && (
          <div className={ui.card} role="alert">
            <span style={{ fontSize: 14 }}>{p.needPayment.body}</span>
            <Link to={`/mypage/payment?return=${encodeURIComponent(here)}`} className={ui.buttonCard}>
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
              <Link to={`/mypage/payment?return=${encodeURIComponent(here)}`} className={ui.buttonSmall} style={{ flex: 1 }}>
                {p.payFailed.change}
              </Link>
            </div>
          </Alert>
        )}

        {r.unconfirmed.length > 0 && (
          <Alert title={p.unconfirmedTitle}>
            <span>{p.unconfirmedBody(unconfirmed)}</span>
          </Alert>
        )}
      </section>

      <Row
        label={<span className={ui.rowSub}>{p.shipTo}</span>}
        value={<span style={{ color: 'var(--color-text)' }}>{a ? `${tr(a.prefecture)}${a.city}${a.street}` : address.loading ? '…' : p.notSet}</span>}
        to={`/mypage/address?return=${encodeURIComponent(here)}`}
      />
      <Row
        label={<span className={ui.rowSub}>{p.payment}</span>}
        value={<span style={{ color: 'var(--color-text)' }}>{payment.data?.method ? tr(payment.data.label) : payment.loading ? '…' : p.notSet}</span>}
        to={`/mypage/payment?return=${encodeURIComponent(here)}`}
      />
      {conv.data && conv.data.stage !== 'closed' && <Row label={p.ask} to={`/messages/${conv.data.id}`} />}
      <PartnerRatings label={texts.rating.partnerRating('buyer')} profile={r.partner} />
      <PartnerBio bio={r.partner.bio} />
      {n.expires_at && <Row label={<span className={ui.rowSub}>{p.deadline}</span>} value={<span style={{ color: 'var(--color-text)' }}>{p.until(dateTime(n.expires_at))}</span>} />}
      <details className={ui.details} style={{ margin: '0 var(--gutter)', borderBottom: '1px solid var(--color-line)' }}>
        <summary style={{ color: 'var(--color-text)', minHeight: 52 }}>{p.details}</summary>
        <dl style={{ margin: '0 0 12px' }}>
          {r.attributes
            .filter((x) => x.value)
            .map((x) => (
              <div key={x.key} className={ui.tableRow}>
                <dt>{texts.attributes[x.key] ?? x.key}</dt>
                <dd>{x.value}</dd>
              </div>
            ))}
          <div className={ui.tableRow}>
            <dt>{p.shippingMethod}</dt>
            <dd>{texts.shipping.methods[r.shipping_method] ?? ''}</dd>
          </div>
          <div className={ui.tableRow}>
            <dt>{p.partner}</dt>
            <dd>{tr(r.partner.display_name)}</dd>
          </div>

        </dl>
      </details>

      <BottomAction>
        {error && (
          <p className={ui.error} role="alert">
            {error}
          </p>
        )}
        <button type="button" className={ui.button} style={{ minHeight: 54, fontSize: 16, fontWeight: 600 }} disabled={busy || waitingNewPrice} onClick={() => void buy()}>
          {busy ? p.buying : p.buy(yen(price))}
        </button>
        <p className={ui.fieldHint} style={{ margin: 0, textAlign: 'center' }}>
          {p.buyNote}
        </p>
        <button type="button" className={ui.buttonText} disabled={busy} onClick={() => (setError(''), void decline())}>
          {p.decline}
        </button>
        <ReportProblem targetType="negotiation" targetId={n.id} />
      </BottomAction>
      {dialog}
    </div>
  )
}
