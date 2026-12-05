import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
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
import { candidateLink, roleTab } from '../lib/agentLinks'
import { dateTime, yen } from '../lib/format'
import { tr } from '../lib/tr'
import { usePolling } from '../lib/usePolling'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.negotiation
const p = texts.purchase

/**
 * 金額の相談の画面。状態で中身が変わる。
 * - まとまった（agreed）・自分が購入者: 購入の確認（探しものの候補の1つ。買えるのは、いちばん早く購入した人）
 * - 相談中・まとまらなかった・期限切れ・売り切れ: いまの状況だけ（経過の一覧は出さない）
 * - 出品者が、まだ売れていない交渉を開いたとき（hidden）: 金額は出さず、出品した商品の詳細（人数だけ）へ案内する
 * 購入者の「戻る」は、どの探しものの候補か分かれば、その候補の一覧へ。
 * 全面のエラーは最初の読み込みだけ。読めたあとの失敗は画面の中に出し、次に成功したら消える。
 */
export function NegotiationPage() {
  const { id } = useParams()
  const nid = Number(id)
  const navigate = useNavigate()
  const agent = useAgent()
  const res = useResource(() => getNegotiation(nid), [nid])
  const n = res.data
  const waiting = n?.status === 'running' || (n?.status === 'agreed' && n.role === 'seller')
  // ほかの人が先に購入した（購入のボタンを押したときに分かった）
  const [soldOut, setSoldOut] = useState(false)

  // どの探しものの候補か。候補の一覧から来たときは URL に付いている。なければ「やること」から探す
  // （売り切れなどで「やること」から消えたあとも戻れるように、一度分かったら覚えておく）
  const [params] = useSearchParams()
  const fromUrl = Number(params.get('intent')) || null
  const fromTurn = agent.data?.your_turn.find((x) => x.negotiation_id === nid)?.intent_id ?? null
  const [known, setKnown] = useState<{ nid: number; intentId: number } | null>(null)
  const found = fromUrl ?? fromTurn
  if (found && (known?.nid !== nid || known.intentId !== found)) setKnown({ nid, intentId: found })
  const intentId = found ?? (known?.nid === nid ? known.intentId : null)
  /** 購入者の戻る先（候補の一覧。分からなければ「探す」タブ） */
  const buyerBack = intentId ? `/intents/${intentId}` : roleTab('buyer')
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

  if (n.status === 'agreed' && n.role === 'buyer' && n.review && !soldOut)
    return (
      <Purchase
        n={n}
        back={buyerBack}
        intentId={intentId}
        reload={res.reload}
        refreshError={res.refreshError}
        onSoldOut={() => {
          setSoldOut(true)
          void res.reload()
          void agent.reload()
        }}
      />
    )

  const seller = n.role === 'seller'
  // 出品者には、売れるまで金額を見せない（まとまっていても、金額は出さない）
  const active = n.status === 'running' || n.status === 'agreed'
  const state = soldOut
    ? p.soldOut
    : seller && active
      ? t.sellerHidden
      : n.status === 'running'
        ? { title: t.running.title, body: `${t.round(n.round, n.max_rounds)}${texts.common.gap}${t.running.body}` }
        : n.status === 'agreed'
          ? { title: `${t.waitingBuyer.title}${texts.common.gap}${n.agreed_price != null ? yen(n.agreed_price) : ''}`, body: t.waitingBuyer.body }
          : n.status === 'completed'
            ? { title: t.completed.title, body: '' }
            : n.status === 'failed'
              ? { title: t.failed.title, body: seller ? t.failed.sell : t.failed.buy }
              : seller
                ? t.goneSeller
                : t.gone
  const back = seller ? roleTab('seller') : buyerBack

  return (
    <div className={ui.page}>
      <AppHeader title={n.item.name || t.title} back backTo={back} />
      {res.refreshError && waiting && <InlineNotice message={res.refreshError} onRetry={() => void res.reload()} />}
      <div className={ui.state} role="status">
        {waiting && !soldOut && <AgentCircle size={72} blink />}
        <h2 className={ui.stateTitle}>{state.title}</h2>
        {state.body && <p className={ui.stateBody}>{state.body}</p>}
        <div className={ui.stateActions}>
          {seller && n.status !== 'completed' && (
            <Link to={`/items/${n.item.id}`} className={ui.buttonOutline}>
              {t.toItem}
            </Link>
          )}
          {!seller && intentId && n.status !== 'completed' && (
            <Link to={buyerBack} className={ui.buttonOutline}>
              {t.toCandidates}
            </Link>
          )}
          <Link to={roleTab(n.role)} className={seller || intentId ? ui.buttonText : ui.buttonOutline}>
            {t.toTab[n.role]}
          </Link>
        </div>
      </div>
    </div>
  )
}

type Problem = { kind: 'priceChanged'; from: number } | { kind: 'address' } | { kind: 'payment' } | { kind: 'payFailed'; message: string } | null

/** 購入の確認。押すと、見ていた金額（expected_price）で支払いが確定し、購入が決まる */
function Purchase({
  n,
  back,
  intentId,
  reload,
  refreshError,
  onSoldOut,
}: {
  n: Negotiation
  /** 戻る先（探しものの候補の一覧。分からなければ「探す」タブ） */
  back: string
  intentId: number | null
  reload: () => Promise<void>
  refreshError: string
  /** 409 already_sold: ほかの人が先に購入した */
  onSoldOut: () => void
}) {
  const navigate = useNavigate()
  const agent = useAgent()
  // 住所・支払い方法の登録から戻ったときも、候補の一覧へ戻れるようにする
  const here = intentId ? candidateLink(n.id, intentId) : `/negotiations/${n.id}`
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
        // ほかの人が先に購入した（買えるのは、いちばん早く購入した人）。支払いはされていない。候補の一覧へ戻れる画面に変える
        if (code === 'already_sold') return onSoldOut(), true
        if (code === 'price_changed') {
          // 読み込み直して、新しい金額を見せる。支払いはまだされていない
          setProblem({ kind: 'priceChanged', from: expected })
          void reload()
          return true
        }
        if (code === 'address_required') return setProblem({ kind: 'address' }), true
        if (code === 'payment_required') return setProblem({ kind: 'payment' }), true
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
          // 期限切れ・取り消し（not_agreed）などは、読み込み直すと状況の表示に変わる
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

  const decline = async () => {
    if (!(await confirm(p.declineConfirm, { ok: p.decline }))) return
    const ok = await run(() => declineNegotiation(n.id))
    if (ok) {
      void agent.reload()
      // 見送るのは、この商品だけ。ほかの候補が並んでいる一覧へ戻る
      navigate(back, { replace: true })
    }
  }

  const unconfirmed = r.unconfirmed.map((k) => texts.attributes[k] ?? k).join(texts.common.listSep)
  const waitingNewPrice = problem?.kind === 'priceChanged'

  return (
    <div className={ui.page}>
      <AppHeader title={p.title} back backTo={back} />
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
