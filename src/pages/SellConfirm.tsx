import type { Dispatch } from 'react'
import { ShippingFields } from '../components/ShippingFields'
import { Alert, AppHeader, BottomAction, StyleChoice, Thumb } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { parsePrice, payout } from '../lib/price'
import { canSubmit, DESCRIPTION_MAX, needsRestrictionConfirm, type SellAction, type SellContext, type SellState } from '../lib/sellFlow'
import { useConfig } from '../lib/useConfig'
import { texts } from '../texts'

const t = texts.sell

/**
 * 出品の確認。「この金額以上なら、確認なしで売れる」ことに同意してから出品する。
 * 同意の前に、販売手数料と受け取れる金額を見せる。
 */
export function SellConfirm({
  state,
  dispatch,
  ctx,
  photoUrl,
  unconfirmed,
  onSubmit,
}: {
  state: SellState
  dispatch: Dispatch<SellAction>
  ctx: SellContext
  photoUrl?: string
  /** 未確認の項目のキー */
  unconfirmed: string[]
  onSubmit: () => void
}) {
  const config = useConfig()
  const { form } = state
  const price = parsePrice(form.minPrice) ?? 0
  const { net } = payout(price, config.fee_percent)
  const busy = state.step === 'submitting'
  const error = state.error
  const errorText = !error ? '' : error.code === 'api' ? error.message : t.problems[error.code]
  const consent = t.consent(yen(price))
  const sub = [texts.conditions[form.condition], form.attrs.accessories?.value].filter(Boolean).join(texts.common.sep)

  return (
    <div className={ui.page}>
      <AppHeader title={t.confirmTitle} back onBack={() => !busy && dispatch({ type: 'back' })} />

      <section className={ui.itemHead}>
        <Thumb url={photoUrl} large />
        <div style={{ minWidth: 0 }}>
          <div className={ui.itemHeadName}>{form.name}</div>
          <div className={ui.itemHeadSub}>{sub}</div>
        </div>
      </section>

      <section className={ui.section} style={{ paddingTop: 20, gap: 0 }}>
        <div className={ui.card} style={{ gap: 6, padding: 18 }}>
          <div className={ui.note}>{t.minPrice}</div>
          <div className={ui.price}>{yen(price)}</div>
          <div className={ui.fieldHint}>{t.hidden}</div>
          <dl style={{ margin: '8px 0 0', borderTop: '1px solid var(--color-line)' }}>
            <div className={ui.tableRow}>
              <dt>{t.fee(config.fee_percent)}</dt>
              <dd>{t.feeNote}</dd>
            </div>
            <div className={ui.tableRow} style={{ paddingBottom: 0 }}>
              <dt>{t.net}</dt>
              <dd style={{ fontWeight: 700 }}>{t.netValue(yen(net))}</dd>
            </div>
          </dl>
        </div>

        <div style={{ padding: '18px 0 14px', borderBottom: '1px solid var(--color-line)' }}>
          <label className={ui.field}>
            <span style={{ fontSize: 14, color: 'var(--color-text)' }}>{t.listing}</span>
            <textarea
              className={ui.textarea}
              value={form.listing}
              maxLength={DESCRIPTION_MAX}
              disabled={busy}
              placeholder={t.listingPlaceholder}
              onChange={(e) => dispatch({ type: 'edit', field: 'listing', value: e.target.value })}
            />
            <span className={ui.fieldHint}>{form.listing.trim() ? (state.listingByAi ? t.listingAiNote : '') : form.description.trim() ? t.listingFallback : t.listingEmpty}</span>
          </label>
        </div>

        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--color-line)' }}>
          <div style={{ fontSize: 14, marginBottom: 10 }}>{t.style}</div>
          <StyleChoice value={form.style} disabled={busy} onChange={(s) => dispatch({ type: 'edit', field: 'style', value: s })} />
        </div>
        <div className={ui.fieldGroup} style={{ padding: '14px 0', borderBottom: '1px solid var(--color-line)' }}>
          <ShippingFields method={form.shipMethod} payer={form.shipPayer} disabled={busy} onChange={(method, payer) => dispatch({ type: 'setShipping', method, payer })} />
        </div>
        <div className={ui.tableRow} style={{ padding: '14px 0', borderBottom: '1px solid var(--color-line)' }}>
          <span className={ui.tableKey} style={{ fontSize: 14 }}>
            {t.unconfirmedRow}
          </span>
          <span className={ui.tableValue} style={{ color: unconfirmed.length ? 'var(--color-danger)' : undefined }}>
            {unconfirmed.length ? unconfirmed.map((k) => texts.attributes[k] ?? k).join(texts.common.sep) : t.noneLabel}
          </span>
        </div>
      </section>

      <section className={ui.section}>
        {needsRestrictionConfirm(state) && state.restriction && (
          <>
            <Alert title={t.confirmNoticeTitle}>
              <span>
                {state.restriction.label && <b>{state.restriction.label}</b>}
                {state.restriction.label && texts.common.colon}
                {state.restriction.ask || state.restriction.message}
              </span>
            </Alert>
            <label className={ui.checkRow}>
              <input type="checkbox" checked={state.restrictionConfirmed} disabled={busy} onChange={(e) => dispatch({ type: 'setRestrictionConfirmed', value: e.target.checked })} />
              <span>{t.restrictionCheck}</span>
            </label>
          </>
        )}
        <label className={ui.checkRow} style={{ padding: 16, border: '1px solid var(--color-outline)', borderRadius: 14 }}>
          <input type="checkbox" checked={state.agreed} disabled={busy} onChange={(e) => dispatch({ type: 'setAgreed', value: e.target.checked })} />
          <span>
            {consent[0]}
            <strong>{consent[1]}</strong>
            {consent[2]}
            <small>{t.consentNote}</small>
          </span>
        </label>
      </section>

      <BottomAction>
        {errorText && (
          <p className={ui.error} role="alert">
            {errorText}
          </p>
        )}
        <button type="button" className={ui.button} disabled={busy || !canSubmit(state, ctx)} onClick={onSubmit}>
          {busy ? t.submitting : t.submit}
        </button>
        <p className={ui.fieldHint} style={{ margin: 0, textAlign: 'center' }}>
          {t.stopNote}
        </p>
      </BottomAction>
    </div>
  )
}
