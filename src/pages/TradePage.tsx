import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { rateOrder, shipOrder } from '../api/negotiations'
import { getTrade, receiveOrder, requestCancel, respondCancel, type Trade } from '../api/trade'
import { AgentLoading } from '../components/agent/Agent'
import { ProfileCard } from '../components/ProfileCard'
import { StarInput, Stars } from '../components/Stars'
import { AppHeader, Empty, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import { locale, texts } from '../texts'
import styles from './TradePage.module.css'
import { tr } from '../lib/tr'

const t = texts.trade
const when = (s: string | null) =>
  s ? new Date(s).toLocaleString(locale, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''

/** 配送の状況（発送済み → 発送中 → 配達中 → 配達済み）。進んだ段階は黒、今の段階は太く */
function Stepper({ trade }: { trade: Trade }) {
  const order = ['awaiting', ...t.steps]
  const now = order.indexOf(trade.stage)
  return (
    <ol className={styles.steps} aria-label={t.stages[trade.stage]}>
      {t.steps.map((s) => {
        const i = order.indexOf(s)
        const state = trade.stage === 'cancelled' ? 'todo' : i < now ? 'done' : i === now ? 'now' : 'todo'
        return (
          <li key={s} className={styles.step} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.stepName}>{t.stages[s]}</span>
            <span className={styles.stepTime}>{when(trade.timeline[s])}</span>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * 取引の画面。1つの取引の、配送の状況・取引の情報・発送先・相手・メッセージ・キャンセルを1ページにまとめる。
 * 販売手数料と販売利益は出品者にだけ、支払い方法は購入者にだけ出る（サーバーがそう返す）。
 */
export function TradePage() {
  const { id } = useParams()
  const [trade, setTrade] = useState<Trade | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [reason, setReason] = useState<string | null>(null)

  const load = useCallback(() => getTrade(Number(id)).then(setTrade), [id])
  useEffect(() => {
    getTrade(Number(id)).then(setTrade, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [id])
  // 発送のあとは、配送の状況が時間で進むので読み直す
  usePolling(load, 15000, !!trade && trade.stage !== 'delivered' && trade.stage !== 'cancelled')

  const act = async (fn: () => Promise<unknown>, confirm?: string) => {
    if (confirm && !window.confirm(confirm)) return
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

  if (!trade)
    return (
      <>
        <AppHeader title={t.title} back />
        {error ? <Empty>{error}</Empty> : <AgentLoading label={texts.common.loading} />}
      </>
    )

  const seller = trade.role === 'seller'
  const live = trade.stage !== 'delivered' && trade.stage !== 'cancelled'
  const pending = trade.cancel && trade.cancel.requested_by && !trade.cancel.cancelled_at ? trade.cancel : null

  // 今やること（1つだけ大きく）
  let action: ReactNode = null
  if (trade.stage === 'cancelled') {
    action = <p className={styles.banner}>{t.cancelled}</p>
  } else if (pending && !pending.mine) {
    action = (
      <div className={styles.action}>
        <p className={styles.lead}>{t.cancelFromPartner}</p>
        <p className={styles.quote}>{pending.reason}</p>
        <div className={styles.twoButtons}>
          <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => void act(() => respondCancel(trade.id, false))}>
            {t.reject}
          </button>
          <button type="button" className={ui.button} disabled={busy} onClick={() => void act(() => respondCancel(trade.id, true), t.approveConfirm)}>
            {t.approve}
          </button>
        </div>
      </div>
    )
  } else if (seller && trade.stage === 'awaiting') {
    action = (
      <div className={styles.action}>
        <p className={styles.lead}>{t.shipLead}</p>
        <button type="button" className={ui.button} disabled={busy} onClick={() => void act(() => shipOrder(trade.id), t.shipConfirm)}>
          {t.ship}
        </button>
      </div>
    )
  } else if (!seller && ['shipped', 'in_transit', 'out_for_delivery'].includes(trade.stage)) {
    action = (
      <div className={styles.action}>
        <p className={styles.lead}>{t.receiveLead}</p>
        <button type="button" className={ui.button} disabled={busy} onClick={() => void act(() => receiveOrder(trade.id), t.receiveConfirm)}>
          {t.receive}
        </button>
      </div>
    )
  } else if (trade.stage === 'delivered' && trade.my_stars === null) {
    action = (
      <div className={styles.action}>
        <p className={styles.lead}>{t.rateLead}</p>
        <StarInput value={stars} onChange={setStars} />
        <label className={ui.field}>
          {texts.rating.comment}
          <input className={ui.input} value={comment} maxLength={200} placeholder={texts.rating.commentPlaceholder} onChange={(e) => setComment(e.target.value)} />
        </label>
        <button
          type="button"
          className={ui.button}
          disabled={busy}
          onClick={() => (stars === 0 ? setError(texts.rating.need) : void act(() => rateOrder(trade.id, stars, comment)))}
        >
          {texts.rating.submit}
        </button>
      </div>
    )
  } else if (trade.stage === 'delivered') {
    action = (
      <p className={styles.banner}>
        {t.done}
        <Stars value={trade.my_stars ?? 0} />
      </p>
    )
  } else {
    action = <p className={styles.banner}>{seller ? t.waitReceive : t.waitShip}</p>
  }

  const info: [string, ReactNode][] = [
    [t.price, <span key="price" className={styles.money}>{yen(trade.price)}</span>],
    ...(seller && trade.fee !== null && trade.profit !== null
      ? ([
          [t.fee(trade.fee_percent), `− ${yen(trade.fee)}`],
          [
            t.profit,
            <span key="profit">
              <span className={styles.money}>{yen(trade.profit)}</span>
              <small className={styles.small}>{t.profitNote}</small>
            </span>,
          ],
        ] as [string, ReactNode][])
      : []),
    [t.shippingMethod, texts.shipping.methods[trade.shipping_method]],
    [t.shippingPayer, texts.shipping.payers[trade.shipping_payer]],
    ...(!seller ? ([[t.payment, tr(trade.payment_label) || t.paymentNone]] as [string, ReactNode][]) : []),
    [t.orderedAt, when(trade.ordered_at)],
    [t.itemId, String(trade.item_id)],
    [t.tradeId, String(trade.id)],
  ]

  const a = trade.ship_to
  return (
    <>
      <AppHeader title={t.title} back />
      <Link to={`/negotiations/${trade.negotiation_id}`} className={styles.item}>
        {trade.item.image_url ? <img className={styles.thumb} src={trade.item.image_url} alt="" /> : <span className={styles.thumbEmpty} />}
        <span className={styles.itemBody}>
          <span className={styles.itemName}>{trade.item.name}</span>
          <span className={styles.stageLabel}>{t.stages[trade.stage]}</span>
        </span>
      </Link>

      {trade.stage !== 'cancelled' && <Stepper trade={trade} />}
      {error && (
        <p className={ui.error} style={{ padding: '0 var(--gutter)' }}>
          {error}
        </p>
      )}
      {action}

      <SectionBand>{t.info}</SectionBand>
      <dl className={styles.info}>
        {info.map(([k, v]) => (
          <div key={k} className={styles.infoRow}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <SectionBand>{t.shipTo(trade.role)}</SectionBand>
      {a ? (
        <address className={styles.address}>
          〒{a.postal_code}
          <br />
          {tr(a.prefecture)}
          {a.city}
          {a.street}
          {a.building && (
            <>
              <br />
              {a.building}
            </>
          )}
          <br />
          {a.recipient_name}{texts.common.gap}{a.phone}
        </address>
      ) : (
        <p className={ui.note} style={{ padding: '16px var(--gutter)' }}>
          {seller ? t.noAddressSeller : t.noAddressBuyer}
          {!seller && (
            <>
              {texts.common.gap}<Link to="/mypage/address">{t.registerAddress}</Link>
            </>
          )}
        </p>
      )}

      <SectionBand>{t.partner(trade.role)}</SectionBand>
      <ProfileCard profile={trade.partner} caption={t.partner(trade.role)} />
      {trade.conversation_id > 0 && <Row label={t.message} to={`/messages/${trade.conversation_id}`} />}
      <Row label={t.negotiation} to={`/negotiations/${trade.negotiation_id}`} />

      {live && (
        <>
          <SectionBand>{t.cancelTitle}</SectionBand>
          {pending?.mine ? (
            <p className={ui.note} style={{ padding: '16px var(--gutter)' }} role="status">
              {t.cancelMine}
              <br />「{pending.reason}」
            </p>
          ) : pending ? null : reason === null ? (
            <Row label={t.cancelAsk} onClick={() => setReason('')} />
          ) : (
            <div className={ui.section}>
              <p className={ui.note} style={{ margin: 0 }}>
                {t.cancelLead}
              </p>
              <label className={ui.field}>
                {t.cancelReason}
                <textarea className={ui.textarea} value={reason} maxLength={500} placeholder={t.cancelPlaceholder} onChange={(e) => setReason(e.target.value)} />
              </label>
              <div className={styles.twoButtons}>
                <button type="button" className={ui.buttonOutline} onClick={() => setReason(null)}>
                  {t.close}
                </button>
                <button
                  type="button"
                  className={ui.button}
                  disabled={busy || !reason.trim()}
                  onClick={() =>
                    void act(async () => {
                      await requestCancel(trade.id, reason)
                      setReason(null)
                    }, t.cancelConfirm)
                  }
                >
                  {t.cancelSubmit}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <div style={{ height: 32 }} />
    </>
  )
}
