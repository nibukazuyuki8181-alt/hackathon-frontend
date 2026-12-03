import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import { getAddress, getPayment, putAddress, putPayment, type Address, type PaymentMethod } from '../api/trade'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts'
import { tr } from '../lib/tr'

const PREFS = ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県',
  '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県',
  '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県']
const BRANDS = ['VISA', 'Mastercard', 'JCB', 'American Express', 'Diners Club']
const METHODS: PaymentMethod[] = ['card', 'convenience', 'bank', 'carrier']

const empty: Address = { recipient_name: '', postal_code: '', prefecture: '', city: '', street: '', building: '', phone: '' }

/** 住所（1人1件）。取引が成立すると、出品者に発送先として伝わる */
export function AddressPage() {
  const t = texts.address
  const [a, setA] = useState<Address | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    getAddress().then((r) => setA(r.address ?? empty), () => setA(empty))
  }, [])
  if (!a)
    return (
      <>
        <AppHeader title={t.title} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )
  const set = (k: keyof Address) => (e: { target: HTMLInputElement | HTMLSelectElement }) => setA({ ...a, [k]: e.target.value })
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      setA((await putAddress(a)).address)
      setMessage(t.saved)
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }
  const field = (k: keyof Address, label: string, props: Record<string, string> = {}) => (
    <label className={ui.field}>
      {label}
      <input className={ui.input} value={a[k]} onChange={set(k)} {...props} />
    </label>
  )
  return (
    <form onSubmit={save} noValidate>
      <AppHeader title={t.title} back />
      <div className={ui.section} style={{ paddingTop: 24 }}>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.lead}
        </p>
        {field('recipient_name', t.recipient, { autoComplete: 'name', maxLength: '60' })}
        {field('postal_code', t.postal, { autoComplete: 'postal-code', inputMode: 'numeric', placeholder: '123-4567', maxLength: '8' })}
        <label className={ui.field}>
          {t.prefecture}
          <select className={ui.select} value={a.prefecture} onChange={set('prefecture')} autoComplete="address-level1">
            <option value="">{t.choose}</option>
            {PREFS.map((p) => (
              <option key={p} value={p}>
                {tr(p)}
              </option>
            ))}
          </select>
        </label>
        {field('city', t.city, { autoComplete: 'address-level2', maxLength: '60' })}
        {field('street', t.street, { autoComplete: 'address-line1', maxLength: '100' })}
        {field('building', t.building, { autoComplete: 'address-line2', maxLength: '100' })}
        {field('phone', t.phone, { autoComplete: 'tel', inputMode: 'tel', placeholder: '090-1234-5678', maxLength: '20' })}
        {message && (
          <p className={ui.note} role="status" style={{ margin: 0, color: 'var(--color-text)' }}>
            {message}
          </p>
        )}
        <button type="submit" className={ui.button} disabled={busy}>
          {t.save}
        </button>
      </div>
    </form>
  )
}

/** いつも使う支払い方法。カードは会社名と下4桁だけ（番号は保存しない） */
export function PaymentPage() {
  const t = texts.payment
  const [current, setCurrent] = useState<string | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('card')
  const [brand, setBrand] = useState(BRANDS[0])
  const [last4, setLast4] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    getPayment().then(
      (r) => {
        setCurrent(tr(r.label))
        if (r.method) setMethod(r.method)
      },
      () => setCurrent(''),
    )
  }, [])
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const r = await putPayment(method, brand, last4)
      setCurrent(tr(r.label))
      setLast4('')
      setMessage(t.saved)
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={save} noValidate>
      <AppHeader title={t.title} back />
      <div className={ui.section} style={{ paddingTop: 24 }}>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.lead}
        </p>
        <div className={ui.field}>
          {t.current}
          <span style={{ fontSize: 15, letterSpacing: '0.04em' }}>{current === null ? texts.common.loading : current || t.none}</span>
        </div>
        <div role="radiogroup" aria-label={t.title} style={{ display: 'flex', flexDirection: 'column' }}>
          {METHODS.map((m) => (
            <label key={m} className={ui.radioRow}>
              <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />
              <span>{t.methods[m]}</span>
            </label>
          ))}
        </div>
        {method === 'card' && (
          <>
            <label className={ui.field}>
              {t.brand}
              <select className={ui.select} value={brand} onChange={(e) => setBrand(e.target.value)}>
                {BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              {t.last4}
              <input
                className={ui.input}
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              <span className={ui.fieldHint}>{t.last4Hint}</span>
            </label>
          </>
        )}
        {message && (
          <p className={ui.note} role="status" style={{ margin: 0, color: 'var(--color-text)' }}>
            {message}
          </p>
        )}
        <button type="submit" className={ui.button} disabled={busy || (method === 'card' && last4.length !== 4)}>
          {t.save}
        </button>
      </div>
    </form>
  )
}
