import { useEffect } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { listConversations } from '../api/conversations'
import { getIntent } from '../api/intents'
import { declineNegotiation, getNegotiation, listMyOrders, runJobs, type Negotiation } from '../api/negotiations'
import { AgentCircle, AgentLoading } from '../components/agent/Agent'
import { Avatar } from '../components/Avatar'
import { ProductFacts } from '../components/ProductFacts'
import { LikeButton } from '../components/LikeButton'
import { PhotoGallery } from '../components/PhotoGallery'
import { ReportProblem } from '../components/ReportProblem'
import { InlineThread } from '../components/Thread'
import { Alert, AppHeader, BottomAction, ErrorState, InlineNotice, Row } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { ChevronIcon } from '../components/icons'
import { candidateLink, checkoutLink, roleTab } from '../lib/agentLinks'
import { yen } from '../lib/format'
import { intentTitle } from '../lib/intentProgress'
import { markCandidateSeen } from '../lib/seenCandidates'
import { tr } from '../lib/tr'
import { shortName } from '../lib/botLine'
import { usePolling } from '../lib/usePolling'
import { useAction, useResource } from '../lib/useResource'
import { useSwipe } from '../lib/useSwipe'
import { texts } from '../texts'
import styles from './NegotiationPage.module.css'

const t = texts.negotiation
const p = texts.purchase

/**
 * 金額の相談の画面。状態で中身が変わる。
 * - まとまった（agreed）・自分が購入者: 商品の詳細（探しものの候補の1つ）。「購入手続きへ」で、支払いの画面（CheckoutPage）に進む
 * - 相談中・まとまらなかった・期限切れ・売り切れ: いまの状況だけ（経過の一覧は出さない）
 * - 出品者が、まだ売れていない交渉を開いたとき（hidden）: 金額は出さず、出品した商品の詳細（人数だけ）へ案内する
 * 購入者の「戻る」は、どの探しものの候補か分かれば、その候補の一覧へ。
 * 全面のエラーは最初の読み込みだけ。読めたあとの失敗は画面の中に出し、次に成功したら消える。
 */
export function NegotiationPage() {
  const { id } = useParams()
  const nid = Number(id)
  const navigate = useNavigate()
  const res = useResource(() => getNegotiation(nid), [nid])
  const n = res.data
  const waiting = n?.status === 'running' || (n?.status === 'agreed' && n.role === 'seller')
  // ほかの人が先に購入した（購入手続きの画面で購入を押したときに分かり、ここへ戻ってきた）
  const soldOut = (useLocation().state as { soldOut?: boolean } | null)?.soldOut === true

  // どの探しものの候補か。交渉の返事（購入者には intent_id が入る）を優先し、読み込む前や古いサーバーでは URL の ?intent= を使う
  const [params] = useSearchParams()
  const intentId = n?.intent_id ?? (Number(params.get('intent')) || null)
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
    return <ItemView n={n} back={buyerBack} intentId={intentId} reload={res.reload} refreshError={res.refreshError} />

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
                : // 取り消された理由が分かれば、理由ごとの文（分からなければ、まとめた文）
                  ((n.status === 'cancelled' && t.ended[n.end_reason ?? '']) || t.gone)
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
              {/* ほかの商品を買った探しものには、もう候補がない */}
              {n.end_reason === 'bought_other' ? t.toIntent : t.toCandidates}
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

/**
 * 購入者が見る商品の詳細（金額がまとまった候補）。写真・商品名・説明・状態・まとまった金額・出品者。
 * いちばん下に「見送る」と「購入手続きへ」を並べる（候補が1件だけのときも、いつでも見送れる）。
 * お届け先・支払い方法は、次の「購入手続き」の画面で確かめる（購入もそこで行う）。
 * 開いたら、この端末で「開いた」と残す（探すタブの「NEW」の印を消す）。
 */
function ItemView({ n, back, intentId, reload, refreshError }: { n: Negotiation; back: string; intentId: number | null; reload: () => Promise<void>; refreshError: string }) {
  const navigate = useNavigate()
  const agent = useAgent()
  const conv = useResource(async () => (await listConversations()).find((c) => c.negotiation_id === n.id) ?? null, [n.id])
  // 見送りの確認に出す、探しものの名前（読めなければ、名前なしの文にする）
  const intent = useResource(async () => (intentId ? getIntent(intentId) : null), [intentId])
  const want = intent.data ? intentTitle(intent.data) : null
  // 同じ探しものの、金額がまとまったほかの候補（探すタブの写真の並びと同じ順）。左右にめくって見られるようにする（12/7）
  const order = (intent.data?.candidates ?? []).filter((c) => c.status === 'matched').map((c) => c.negotiation_id)
  const at = order.indexOf(n.id)
  const prevId = at > 0 ? order[at - 1] : null
  const nextId = at >= 0 && at < order.length - 1 ? order[at + 1] : null
  const go = (id: number | null, dir: 'prev' | 'next') => {
    if (id != null && intentId != null) navigate(candidateLink(id, intentId), { replace: true, state: { swipe: dir } })
  }
  const swipe = useSwipe((dir) => go(dir === 'left' ? nextId : prevId, dir === 'left' ? 'next' : 'prev'))
  const location = useLocation()
  const came = (location.state as { swipe?: 'prev' | 'next' } | null)?.swipe
  useEffect(() => markCandidateSeen(n.id), [n.id])
  // PC では、キーボードの ← → でも候補をめくれる（12/12）。入力中や、写真・確認の画面を開いているときは何もしない
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return
      const el = document.activeElement
      if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]')) return
      const next = e.key === 'ArrowRight'
      const id = next ? nextId : prevId
      if (id == null || intentId == null) return
      e.preventDefault()
      navigate(candidateLink(id, intentId), { replace: true, state: { swipe: next ? 'next' : 'prev' } })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prevId, nextId, intentId, navigate])
  const { busy, error, run } = useAction()
  const [confirm, dialog] = useConfirm()
  const r = n.review
  if (!r) return null
  const price = n.agreed_price ?? 0
  const seller = tr(r.partner.display_name) || texts.messages.partnerFallback

  const decline = async () => {
    const c = p.declineConfirm
    const message = c.body(n.item.name || texts.want.candidates.noName, want ? shortName(want, 24) : null)
    if (!(await confirm(message, { title: c.title, ok: p.decline, cancel: c.cancel, danger: true, sheet: true }))) return
    const ok = await run(() => declineNegotiation(n.id))
    if (ok) {
      void agent.reload()
      // 見送るのは、この商品だけ。ほかの候補が並んでいる一覧へ戻る
      navigate(back, { replace: true })
    }
  }

  const unconfirmed = r.unconfirmed.map((k) => texts.attributes[k] ?? k).join(texts.common.listSep)
  const attributes = r.attributes.filter((x) => x.value)

  return (
    <div className={`${ui.page} ${came === 'next' ? styles.slideNext : came === 'prev' ? styles.slidePrev : ''}`} {...swipe}>
      <AppHeader title={p.itemTitle} back backTo={back} />
      {refreshError && <InlineNotice message={refreshError} onRetry={() => void reload()} />}
      {prevId != null && (
        <button type="button" className={styles.edge} data-side="prev" aria-label={p.prevCandidate} onClick={() => go(prevId, 'prev')}>
          <ChevronIcon size={16} />
        </button>
      )}
      {nextId != null && (
        <button type="button" className={styles.edge} data-side="next" aria-label={p.nextCandidate} onClick={() => go(nextId, 'next')}>
          <ChevronIcon size={16} />
        </button>
      )}

      <section className={ui.section} style={{ gap: 0 }}>
        {/* 右上に、いいねのハート（探すタブの四角と同じ値。古いサーバーで liked が返らなければ出さない） */}
        <PhotoGallery images={r.images} heroOverlay={r.liked != null && <LikeButton itemId={n.item.id} liked={r.liked} inset={10} popup="below" />} />
        <h2 style={{ margin: '16px 0 0', fontSize: 20, fontWeight: 700, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{n.item.name}</h2>
        <p className={ui.note} style={{ marginTop: 4 }}>
          {texts.conditions[r.condition]}
        </p>
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '2px 10px', marginTop: 14 }}>
          <span className={ui.price}>{yen(price)}</span>
          <span className={ui.note}>{r.shipping_payer === 'buyer' ? p.shippingBuyer : p.shippingIncluded}</span>
        </div>
        {r.description && <p style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.8, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.description}</p>}
      </section>

      <ProductFacts text={r.knowledge} />

      {r.unconfirmed.length > 0 && (
        <section className={ui.section} style={{ paddingTop: 0 }}>
          <Alert title={p.unconfirmedTitle}>
            <span>{p.unconfirmedBody(unconfirmed)}</span>
          </Alert>
        </section>
      )}

      {/* 出品者の名前を押すと、その人のプロフィール（評価・ひとこと）を開く（12/7）。会話がまだ読めないときは押せない行のまま */}
      {(() => {
        const who = (
          <>
            <span className={ui.rowSub}>{p.partner}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <Avatar url={r.partner.avatar_url || undefined} size={32} name={seller} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seller}</span>
              {conv.data && <ChevronIcon size={16} />}
            </span>
          </>
        )
        const style = { borderTop: '1px solid var(--color-line)', color: 'var(--color-text)', textDecoration: 'none' }
        return conv.data ? (
          <Link to={`/messages/${conv.data.id}/partner?back=${encodeURIComponent(location.pathname + location.search)}`} className={ui.row} style={style} aria-label={p.sellerProfile(seller)}>
            {who}
          </Link>
        ) : (
          <div className={ui.row} style={style}>
            {who}
          </div>
        )
      })()}
      <details open className={ui.details} style={{ margin: '0 var(--gutter)', borderBottom: '1px solid var(--color-line)' }}>
        <summary style={{ color: 'var(--color-text)', minHeight: 52 }}>{p.details}</summary>
        <dl style={{ margin: '0 0 12px' }}>
          {attributes.map((x) => (
            <div key={x.key} className={ui.tableRow}>
              <dt>{texts.attributes[x.key] ?? x.key}</dt>
              <dd>{x.value}</dd>
            </div>
          ))}
          <div className={ui.tableRow}>
            <dt>{p.shippingMethod}</dt>
            <dd>{texts.shipping.methods[r.shipping_method] ?? ''}</dd>
          </div>
        </dl>
      </details>
      {conv.data && conv.data.stage !== 'closed' && (
        <InlineThread key={conv.data.id} cid={conv.data.id} title={p.ask} placeholder={texts.messages.askPlaceholder} />
      )}
      {n.redo_available && <Row label={p.redo} to={`/negotiations/${n.id}/redo`} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px var(--gutter) 8px' }}>
        <ReportProblem targetType="negotiation" targetId={n.id} />
      </div>

      <BottomAction>
        {error && (
          <p className={ui.error} role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <p className={ui.note} style={{ margin: 0, fontSize: 12, textAlign: 'center', color: 'var(--color-text-faint)' }}>
          {p.declineNote}
        </p>
        {/* 見送る（線だけ・1）と購入手続きへ（主なボタン・2）を横に並べる */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: 10 }}>
          <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => void decline()} style={{ minHeight: 54, fontSize: 16, fontWeight: 700, padding: '8px 12px' }}>
            {p.decline}
          </button>
          <Link to={checkoutLink(n.id, intentId)} className={ui.button} style={{ minHeight: 54, fontSize: 16, fontWeight: 700, padding: '8px 12px' }}>
            {p.toCheckout}
          </Link>
        </div>
      </BottomAction>
      {dialog}
    </div>
  )
}
