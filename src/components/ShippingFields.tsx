import type { ShippingMethod, ShippingPayer } from '../api/trade'
import { texts } from '../texts/ja'
import ui from './ui.module.css'

const s = texts.shipping
const METHODS = Object.keys(s.methods) as ShippingMethod[]
const PAYERS = Object.keys(s.payers) as ShippingPayer[]

/** 配送方法と送料の負担 */
export function ShippingFields({
  method,
  payer,
  disabled = false,
  onChange,
}: {
  method: ShippingMethod
  payer: ShippingPayer
  disabled?: boolean
  onChange: (m: ShippingMethod, p: ShippingPayer) => void
}) {
  return (
    <>
      <label className={ui.field}>
        {s.method}
        <select className={ui.select} value={method} disabled={disabled} onChange={(e) => onChange(e.target.value as ShippingMethod, payer)}>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {s.methods[m]}
            </option>
          ))}
        </select>
      </label>
      <label className={ui.field}>
        {s.payer}
        <select className={ui.select} value={payer} disabled={disabled} onChange={(e) => onChange(method, e.target.value as ShippingPayer)}>
          {PAYERS.map((p) => (
            <option key={p} value={p}>
              {s.payers[p]}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
