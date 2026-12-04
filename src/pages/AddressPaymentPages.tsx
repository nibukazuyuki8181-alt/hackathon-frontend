import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getAddress, getPayment, putAddress, putPayment, type Address, type PaymentMethod } from '../api/trade'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, BottomAction, ErrorState } from '../components/ui'
import ui from '../components/ui.module.css'
import { tr } from '../lib/tr'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const PREFS = ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県',
  '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県',
  '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県']
const BRANDS = ['VISA', 'Mastercard', 'JCB', 'American Express', 'Diners Club']
const METHODS: PaymentMethod[] = ['card', 'convenience', 'bank', 'carrier']

const empty: Address = { recipient_name: '', postal_code: '', prefecture: '', city: '', street: '', building: '', phone: '' }

/** 購入の確認から来たときの戻り先（?return=/negotiations/5）。アプリの中のパスだけ受け付ける */
function useReturnTo(): string | null {
  const [params] = useSearchParams()
  const r = params.get('return')
  return r && r.startsWith('/') && !r.startsWith('//') ? r : null
}

/** 住所（1人1件）。購入すると、出品者に送り先として伝わる */
export function AddressPage() {
  const t = texts.address
  const navigate = useNavigate()
  const returnTo = useReturnTo()
  const res = useResource(async () => (await getAddress()).address ?? empty, [])
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  const a = res.data
  if (!a)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo="/mypage/settings/account" />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )
  const set = (k: keyof Address) => (e: { target: HTMLInputElement | HTMLSelectElement }) => {
    setSaved(false)
    res.setData({ ...a, [k]: e.target.value })
  }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaved(false)
    const ok = await run(async () => res.setData((await putAddress(a)).address))
    if (!ok) return
    if (returnTo) navigate(returnTo, { replace: true })
    else setSaved(true)
  }
  const field = (k: keyof Address, label: string, props: Record<string, string> = {}) => (
    <label className={ui.field}>
      {label}
      <input className={ui.input} value={a[k]} onChange={set(k)} {...props} />
    </label>
  )
  return (
    <form className={ui.page} onSubmit={(e) => void save(e)} noValidate>
      <AppHeader title={t.title} back backTo="/mypage/settings/account" />
      <div className={ui.section} style={{ paddingTop: 24 }}>
        <p className={ui.note}>{t.lead}</p>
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
      </div>
      <BottomAction>
        <p className={error ? ui.error : ui.note} role="status">
          {error || (saved ? t.saved : '')}
        </p>
        <button type="submit" className={ui.button} disabled={busy}>
          {t.save}
        </button>
      </BottomAction>
    </form>
  )
}

/**
 * 支払い方法。カードは会社名と下4桁だけ（番号そのものは入力も保存もしない）。
 * デモのため、実際の請求は行わない。
 */
export function PaymentPage() {
  const t = texts.payment
  const navigate = useNavigate()
  const returnTo = useReturnTo()
  const res = useResource(getPayment, [])
  const [method, setMethod] = useState<PaymentMethod | null>(null)
  const [brand, setBrand] = useState(BRANDS[0])
  const [last4, setLast4] = useState('')
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  const current = res.data

  if (!current)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo="/mypage/settings/account" />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const picked = method ?? (current.method || 'card')
  // 登録済みのカードをそのまま使うときは、下4桁を入れ直さなくてよい
  const keepCard = picked === 'card' && current.method === 'card' && last4 === ''
  const canSave = picked !== 'card' || keepCard || last4.length === 4
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaved(false)
    const ok = keepCard || (await run(async () => res.setData(await putPayment(picked, picked === 'card' ? brand : '', picked === 'card' ? last4 : ''))))
    if (!ok) return
    setLast4('')
    setMethod(null)
    if (returnTo) navigate(returnTo, { replace: true })
    else setSaved(true)
  }

  return (
    <form className={ui.page} onSubmit={(e) => void save(e)} noValidate>
      <AppHeader title={t.title} back backTo="/mypage/settings/account" />
      <div role="radiogroup" aria-label={t.title} className={ui.section} style={{ paddingTop: 20, gap: 10 }}>
        {METHODS.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={picked === m}
            className={ui.option}
            onClick={() => {
              setSaved(false)
              setMethod(m)
            }}
          >
            <span>
              {t.methods[m]}
              {current.method === m && current.label && (
                <span className={ui.note} style={{ display: 'block', fontSize: 12, fontWeight: 400, marginTop: 2 }}>
                  {tr(current.label)}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
      {picked === 'card' && (
        <div className={ui.section} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, paddingTop: 0 }}>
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
              placeholder={current.method === 'card' ? '••••' : ''}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </label>
        </div>
      )}
      <p className={ui.fieldHint} style={{ margin: 0, padding: '0 var(--gutter)' }}>
        {t.demoNote}
      </p>
      <BottomAction>
        <p className={error ? ui.error : ui.note} role="status">
          {error || (saved ? t.saved : '')}
        </p>
        <button type="submit" className={ui.button} disabled={busy || !canSave}>
          {returnTo ? t.use : t.save}
        </button>
      </BottomAction>
    </form>
  )
}
