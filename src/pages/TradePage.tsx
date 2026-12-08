import { useState, type FormEvent, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { shipOrder } from '../api/negotiations'
import { getTrade, receiveOrder, requestCancel, respondCancel, type CancelReasonCode, type Trade } from '../api/trade'
import { AgentLoading } from '../components/agent/Agent'
import { ReportProblem } from '../components/ReportProblem'
import { PartnerBio, RatingForm, RatingSummary, Stars } from '../components/Stars'
import { InlineThread } from '../components/Thread'
import { PhotoGallery } from '../components/PhotoGallery'
import { AppHeader, BottomAction, ErrorState, InlineNotice, Row, Thumb, TradeProgress } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { roleTab } from '../lib/agentLinks'
import { dateOnly, dateTime, yen } from '../lib/format'
import { tr } from '../lib/tr'
import { useConfig } from '../lib/useConfig'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.trade

/** 取引の進み具合の段（0: 売買が成立 / 1: 発送 / 2: 受け取り / 3: すべて済み） */
const progressOf = (stage: Trade['stage']) => (stage === 'awaiting' ? 1 : stage === 'delivered' ? 3 : 2)

/**
 * 取引の画面。いまやること（発送する・受け取る・取り消しの申請に答える）を1つだけ大きく出す。
 * 支払いは購入のときに済んでいる（代金は運営が預かり、受け取りの確認で出品者の売上になる）。
 */
export function TradePage() {
  const { id } = useParams()
  const agent = useAgent()
  const config = useConfig()
  const res = useResource(() => getTrade(Number(id)), [id], { pollMs: 15000 })
  const [mode, setMode] = useState<'main' | 'cancel'>('main')
  const [copied, setCopied] = useState(false)
  // 評価の入力を開いているか。やることリストの「評価する」から来たとき（?rate=1）は、はじめから開く
  const [params] = useSearchParams()
  const [rating, setRating] = useState(params.get('rate') === '1')
  // 発送の期限を過ぎているかは、画面を開いた時刻で見る
  const [openedAt] = useState(() => Date.now())
  const { busy, error, run } = useAction()
  const [confirm, dialog] = useConfirm()
  const trade = res.data

  if (!trade)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo={roleTab()} />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const seller = trade.role === 'seller'
  const cancelled = trade.stage === 'cancelled'
  const live = trade.stage !== 'delivered' && !cancelled
  const pending = live && trade.cancel?.requested_by && !trade.cancel.cancelled_at ? trade.cancel : null
  const shipped = !!trade.timeline.shipped
  const toShip = seller && trade.stage === 'awaiting'
  const toReceive = !seller && live && trade.stage !== 'awaiting'
  const deadlinePassed = !!trade.ship_deadline && trade.stage === 'awaiting' && new Date(trade.ship_deadline).getTime() < openedAt

  /** 操作して、取引とエージェントの状況を読み直す */
  const act = async (fn: () => Promise<unknown>, ask?: { message: string; ok: string }) => {
    if (ask && !(await confirm(ask.message, { ok: ask.ok }))) return false
    const ok = await run(fn)
    await res.reload()
    void agent.reload()
    return ok
  }

  if (mode === 'cancel' && live && !pending)
    return (
      <CancelForm
        trade={trade}
        immediate={!seller && deadlinePassed}
        busy={busy}
        error={error}
        onClose={() => setMode('main')}
        onSubmit={async (code, note) => {
          if (await act(() => requestCancel(trade.id, code, note))) setMode('main')
        }}
      />
    )

  const a = trade.ship_to
  const addressText = a ? `〒${a.postal_code}\n${tr(a.prefecture)}${a.city}${a.street}${a.building ? `\n${a.building}` : ''}\n${t.honorific(a.recipient_name)}` : ''
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${addressText}\n${a?.phone ?? ''}`.trim())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // コピーできない環境では、表示されている住所を手で写してもらう
    }
  }

  const info: [string, ReactNode][] = [
    [t.price, yen(trade.price)],
    ...(seller && trade.fee !== null && trade.profit !== null
      ? ([
          [t.fee(trade.fee_percent), `− ${yen(trade.fee)}`],
          [t.profit, `${yen(trade.profit)}${texts.common.gap}${t.profitNote}`],
        ] as [string, ReactNode][])
      : []),
    ...(trade.payout_status ? ([[t.payoutLabel, t.payout[trade.payout_status] ?? '']] as [string, ReactNode][]) : []),
    [t.shippingMethod, texts.shipping.methods[trade.shipping_method] ?? ''],
    [t.shippingPayer, texts.shipping.payers[trade.shipping_payer] ?? ''],
    // 購入者には、購入のときに伝えたお届け先も出す（出品者には、上の「送り先」に出る）
    ...(!seller && a ? ([[t.deliverTo, <span key="address" style={{ whiteSpace: 'pre-line' }}>{addressText}</span>]] as [string, ReactNode][]) : []),
    ...(!seller ? ([[t.payment, [tr(trade.payment_label), trade.payment_status ? t.paymentStatus[trade.payment_status] : ''].filter(Boolean).join(texts.common.sep)]] as [string, ReactNode][]) : []),
    [t.orderedAt, dateTime(trade.ordered_at)],
  ]

  const sub = seller ? t.sold(yen(trade.price)) : [t.bought(yen(trade.price)), trade.timeline.shipped ? t.shippedOn(dateOnly(trade.timeline.shipped)) : ''].filter(Boolean).join(texts.common.sep)

  return (
    <div className={ui.page}>
      <AppHeader title={toShip ? t.shipTitle : toReceive ? t.receiveTitle : t.title} back backTo={roleTab(trade.role)} />
      {res.refreshError && <InlineNotice message={res.refreshError} onRetry={() => void res.reload()} />}
      {!cancelled && <TradeProgress now={progressOf(trade.stage)} />}

      <section className={ui.itemHead}>
        <Thumb url={trade.item.image_url} large />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={ui.itemHeadName}>{trade.item.name}</div>
          <div className={ui.itemHeadSub}>{sub}</div>
        </div>
      </section>
      <TradeItemDetail detail={trade.item_detail} />

      <section className={ui.section} style={{ paddingTop: 20 }}>
        {cancelled && (
          <div className={ui.card} role="status">
            <strong>{t.cancelled}</strong>
            <span style={{ fontSize: 14 }}>{seller ? t.refundedSeller(yen(trade.price), shipped) : t.refundedBuyer(yen(trade.price))}</span>
          </div>
        )}

        {pending && !pending.mine && (
          <div className={ui.cardOutline} role="status">
            <strong>{t.cancelFromPartner}</strong>
            {trade.cancel_reason_code && <span style={{ fontSize: 14 }}>{t.reasonsByRole[seller ? 'buyer' : 'seller'][trade.cancel_reason_code] ?? ''}</span>}
            {pending.reason && <span style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>「{pending.reason}」</span>}
            <span className={ui.note}>{t.cancelRespondNote(yen(trade.price), trade.role, shipped)}</span>
            <div className={ui.dialogActions}>
              <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => void act(() => respondCancel(trade.id, false))}>
                {t.reject}
              </button>
              <button type="button" className={ui.button} disabled={busy} onClick={() => void act(() => respondCancel(trade.id, true), { message: t.approveConfirm, ok: t.approve })}>
                {t.approve}
              </button>
            </div>
          </div>
        )}
        {pending?.mine && (
          <div className={ui.card} role="status" style={{ fontSize: 14 }}>
            {t.cancelMine}
          </div>
        )}

        {toShip && (
          <>
            <div className={ui.card} style={{ gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={ui.note}>{t.shipTo}</span>
                {a && (
                  <button type="button" className={ui.buttonSmall} style={{ fontSize: 12 }} onClick={() => void copy()}>
                    <span role="status">{copied ? t.copied : t.copy}</span>
                  </button>
                )}
              </div>
              {a ? (
                <address style={{ fontStyle: 'normal', fontSize: 15, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                  {addressText}
                  {a.phone && `\n${a.phone}`}
                </address>
              ) : (
                <span style={{ fontSize: 14 }}>{t.noAddress}</span>
              )}
            </div>
            {trade.ship_deadline && (
              <p className={deadlinePassed ? ui.warn : ui.note} style={{ color: deadlinePassed ? undefined : 'var(--color-text)' }}>
                {t.shipDeadline(dateTime(trade.ship_deadline))}
                {deadlinePassed && `${texts.common.gap}${t.shipDeadlinePassed}`}
              </p>
            )}
            <p className={ui.note} style={{ fontSize: 12 }}>
              {t.shipNote[trade.shipping_payer] ?? ''}
              {t.payoutNote(config.auto_complete_days)}
            </p>
          </>
        )}

        {toReceive && !pending && (
          <>
            <div className={ui.card} style={{ fontSize: 14, lineHeight: 1.8 }}>{t.receiveLead}</div>
            <p className={ui.note} style={{ fontSize: 12 }}>
              {t.receiveCancelNote}
            </p>
          </>
        )}

        {live && !toShip && !toReceive && !pending && (
          <div className={ui.card} role="status" style={{ fontSize: 14, lineHeight: 1.8 }}>
            {seller ? `${t.waitReceive}${t.payoutNote(config.auto_complete_days)}` : t.waitShip}
            {!seller && trade.ship_deadline && <span className={ui.note}>{t.shipDeadline(dateTime(trade.ship_deadline))}</span>}
          </div>
        )}
        {trade.stage === 'delivered' && (
          <div className={ui.card} role="status" style={{ fontSize: 14 }}>
            {t.done}
            {trade.my_rating && (
              <span>
                {texts.rating.mine}
                {texts.common.gap}
                <Stars value={trade.my_rating.stars} size={16} />
              </span>
            )}
            {trade.partner_rating ? (
              <span>
                {texts.rating.fromPartner}
                {texts.common.gap}
                <Stars value={trade.partner_rating.stars} size={16} />
                {trade.partner_rating.comment && <span style={{ display: 'block', whiteSpace: 'pre-wrap' }}>「{trade.partner_rating.comment}」</span>}
              </span>
            ) : (
              // 項目がまだ返ってこないバックエンドでは、何も出さない
              trade.partner_rating === null && <span className={ui.note}>{texts.rating.pendingPartner}</span>
            )}
          </div>
        )}
        {trade.stage === 'delivered' && trade.can_rate && !trade.my_rating && (rating ? (
          <RatingForm
            orderId={trade.id}
            onLater={() => setRating(false)}
            onDone={() => {
              setRating(false)
              void res.reload()
              void agent.reload()
            }}
          />
        ) : (
          <button type="button" className={ui.button} onClick={() => setRating(true)}>
            {texts.rating.open}
          </button>
        ))}
      </section>

      {/* 相手とのメッセージ（最新の数件と入力欄）。全体は、メッセージの画面で見る */}
      {/* 相手を評価したあとは、メッセージは送れないので出さない（12/7） */}
      {trade.conversation_id > 0 && !trade.my_rating && <InlineThread key={trade.conversation_id} cid={trade.conversation_id} title={t.messagesWith(trade.role)} />}

      <Row
        label={
          <>
            <span className={ui.rowSub}>{texts.rating.partner(trade.role)}</span>
            {texts.common.gap}
            {tr(trade.partner.display_name)}
          </>
        }
        value={<RatingSummary avg={trade.partner.rating_avg} count={trade.partner.rating_count} />}
      />
      <PartnerBio bio={trade.partner.bio} />
      <details className={ui.details} style={{ margin: '0 var(--gutter)', borderBottom: '1px solid var(--color-line)' }}>
        <summary style={{ color: 'var(--color-text)', minHeight: 52, fontSize: 15 }}>{t.info}</summary>
        <dl style={{ margin: '0 0 12px' }}>
          {info.map(([k, v]) => (
            <div key={k} className={ui.tableRow}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p style={{ margin: '0 0 14px', fontSize: 12, lineHeight: 1.6, color: 'var(--color-text-faint)' }}>
          {texts.purchase.demoNote.title}
          {texts.purchase.demoNote.body}
        </p>
      </details>
      {live && !pending && (
        <button type="button" className={ui.rowDanger} onClick={() => setMode('cancel')}>
          {t.cancelAsk}
        </button>
      )}
      <div style={{ padding: '4px var(--gutter) 16px' }}>
        <ReportProblem targetType="order" targetId={trade.id} />
      </div>

      {((toShip && !pending) || (toReceive && !pending) || error) && (
        <BottomAction>
          {error && (
            <p className={ui.error} role="alert">
              {error}
            </p>
          )}
          {/* 取り消しの申請が出ている間は発送できない（先に申請に答える） */}
          {toShip && !pending && (
            <button type="button" className={ui.button} disabled={busy} onClick={() => void act(() => shipOrder(trade.id), { message: t.shipConfirm, ok: t.ship })}>
              {t.ship}
            </button>
          )}
          {toReceive && !pending && (
            <button
              type="button"
              className={ui.button}
              disabled={busy}
              onClick={() =>
                // 受け取ったら、そのまま相手の評価の入力を出す（「あとで」なら、やることリストに残る）
                void act(() => receiveOrder(trade.id), { message: t.receiveConfirm, ok: t.receive }).then((ok) => ok && setRating(true))
              }
            >
              {t.receive}
            </button>
          )}
        </BottomAction>
      )}
      {dialog}
    </div>
  )
}

/** 取り消し（返金）の申請。理由を選び、任意で相手に伝えることを書く */
function CancelForm({
  trade,
  immediate,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  trade: Trade
  /** 発送の期限を過ぎていて、申請するとすぐに成立する */
  immediate: boolean
  busy: boolean
  error: string
  onClose: () => void
  onSubmit: (code: CancelReasonCode, note: string) => Promise<void>
}) {
  const reasons = t.reasonsByRole[trade.role]
  const codes = Object.keys(reasons) as CancelReasonCode[]
  const [code, setCode] = useState<CancelReasonCode>(codes[0])
  const [note, setNote] = useState('')
  const lead = t.cancelLead(yen(trade.price), trade.role, !!trade.timeline.shipped)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void onSubmit(code, note.trim())
  }
  return (
    <form className={ui.page} onSubmit={submit}>
      <AppHeader title={t.cancelTitle} back onBack={onClose} />
      <section className={ui.itemHead}>
        <Thumb url={trade.item.image_url} large />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={ui.itemHeadName}>{trade.item.name}</div>
          <div className={ui.itemHeadSub}>{t.cancelStatus(yen(trade.price), t.stages[trade.stage] ?? '')}</div>
        </div>
      </section>
      <section className={ui.section} style={{ paddingTop: 20 }}>
        <div className={ui.card} style={{ display: 'block', fontSize: 14, lineHeight: 1.8 }}>
          {lead[0]}
          <strong>{lead[1]}</strong>
          {lead[2]}
        </div>
        {immediate && (
          <p className={ui.note} style={{ color: 'var(--color-accent)' }} role="status">
            {t.cancelImmediate}
          </p>
        )}
        <div role="radiogroup" aria-label={t.reason} className={ui.fieldGroup} style={{ gap: 8 }}>
          <div style={{ fontSize: 14 }}>{t.reason}</div>
          {codes.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={code === c} className={ui.option} style={{ fontSize: 14, fontWeight: 400, minHeight: 52 }} onClick={() => setCode(c)}>
              {reasons[c]}
            </button>
          ))}
        </div>
        <label className={ui.field} style={{ fontSize: 14, color: 'var(--color-text)' }}>
          {t.cancelNote}
          <span className={ui.fieldHint}>{t.optional}</span>
          <textarea className={ui.textarea} rows={3} value={note} maxLength={500} placeholder={t.cancelPlaceholder} onChange={(e) => setNote(e.target.value)} />
        </label>
      </section>
      <BottomAction>
        {error && (
          <p className={ui.error} role="alert">
            {error}
          </p>
        )}
        <button className={ui.buttonOutline} style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)', fontWeight: 500 }} disabled={busy}>
          {t.cancelSubmit}
        </button>
        <button type="button" className={ui.buttonText} onClick={onClose}>
          {t.cancelClose}
        </button>
      </BottomAction>
    </form>
  )
}

/** 取引した商品の写真・状態・説明・項目（何を買ったか・売ったかが分かるように。12/7）。データがなければ何も出さない */
function TradeItemDetail({ detail }: { detail?: Trade['item_detail'] }) {
  if (!detail) return null
  const attrs = detail.attributes.filter((x) => x.value)
  return (
    <section className={ui.section} style={{ gap: 0, paddingTop: 8 }} aria-label={texts.trade.itemDetail}>
      {detail.images.length > 0 && <PhotoGallery images={detail.images} />}
      <p className={ui.note} style={{ marginTop: 12 }}>
        {texts.conditions[detail.condition as keyof typeof texts.conditions] ?? ''}
      </p>
      {detail.description && <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.8, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{detail.description}</p>}
      {attrs.length > 0 && (
        <dl style={{ margin: '12px 0 0' }}>
          {attrs.map((x) => (
            <div key={x.key} className={ui.tableRow}>
              <dt>{texts.attributes[x.key] ?? x.key}</dt>
              <dd>{x.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
