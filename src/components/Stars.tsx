import { useState, type FormEvent } from 'react'
import { ApiError, errorMessage } from '../api/client'
import type { PublicProfile, ReceivedRating } from '../api/negotiations'
import { rateOrder } from '../api/trade'
import { dateOnly } from '../lib/format'
import { texts } from '../texts'
import ui from './ui.module.css'

const t = texts.rating

/** 星の数を ★ で表す（読み上げでは「星4」）。付いていない星は暗い色 */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const full = Math.max(0, Math.min(5, Math.round(value)))
  return (
    <span role="img" aria-label={t.starsLabel(value)} style={{ fontSize: size, whiteSpace: 'nowrap', color: 'var(--color-accent)' }}>
      {'★'.repeat(full)}
      <span style={{ color: 'var(--color-outline)' }}>{'★'.repeat(5 - full)}</span>
    </span>
  )
}

/** 受けた評価の平均と数（「★4.8（12件）」）。評価がなければ「評価はまだありません」。項目がまだ返ってこないときも同じ */
export function RatingSummary({ avg, count }: { avg?: number | null; count?: number | null }) {
  if (!count || avg == null) return <span>{t.none}</span>
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      <span aria-hidden="true" style={{ color: 'var(--color-accent)' }}>
        ★
      </span>
      {t.summary(avg, count)}
    </span>
  )
}

/** 星1〜5を押して選ぶ（押せる範囲は 44px） */
export function StarInput({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <span role="radiogroup" aria-label={t.choose} style={{ display: 'inline-flex' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={t.starsLabel(n)}
          disabled={disabled}
          onClick={() => onChange(n)}
          style={{ width: 48, height: 48, border: 'none', borderRadius: 24, background: 'none', cursor: 'pointer', fontSize: 30, lineHeight: 1, color: n <= value ? 'var(--color-accent)' : 'var(--color-outline)' }}
        >
          ★
        </button>
      ))}
    </span>
  )
}

/**
 * 取引の相手を評価する（取引が終わったあと、1人1回）。星5つを押して選び、ひとこと（任意・200文字まで）を付けられる。
 * ひとことに連絡先やアプリ外の支払いの話があると送れない（422 message_blocked）。書いた文は残し、欄の上に理由を出す。
 */
export function RatingForm({ orderId, onDone, onLater }: { orderId: number; onDone: () => void; onLater: () => void }) {
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (stars === 0) return setError(t.need)
    setBusy(true)
    setError('')
    try {
      await rateOrder(orderId, stars, comment.trim())
      onDone()
    } catch (err) {
      setError(err instanceof ApiError && err.code === 'message_blocked' ? (texts.messages.blocked[String(err.data.reason)] ?? err.message) : errorMessage(err))
      setBusy(false)
    }
  }
  return (
    <form className={ui.cardOutline} onSubmit={(e) => void submit(e)}>
      <strong>{t.lead}</strong>
      <span className={ui.note}>{t.note}</span>
      <div style={{ textAlign: 'center' }}>
        <StarInput value={stars} disabled={busy} onChange={(v) => (setError(''), setStars(v))} />
      </div>
      {error && (
        <p className={ui.error} role="alert">
          {error}
        </p>
      )}
      <label className={ui.field}>
        <span>
          {t.comment}
          {texts.common.gap}
          <span className={ui.fieldHint}>{texts.trade.optional}</span>
        </span>
        <textarea className={ui.textarea} style={{ minHeight: 80 }} value={comment} maxLength={200} placeholder={t.commentPlaceholder} disabled={busy} onChange={(e) => setComment(e.target.value)} />
      </label>
      <button className={ui.button} disabled={busy || stars === 0}>
        {t.submit}
      </button>
      <button type="button" className={ui.buttonText} disabled={busy} onClick={onLater}>
        {t.later}
      </button>
    </form>
  )
}

/** もらった評価1件（星・ひとこと・売ったとき／買ったとき・商品名・日付。あるものだけ出す） */
export function RatingItem({ rating }: { rating: ReceivedRating }) {
  const meta = [rating.role ? t.role[rating.role] : '', rating.item_name ?? '', rating.created_at ? dateOnly(rating.created_at) : ''].filter(Boolean).join(texts.common.sep)
  return (
    <li style={{ padding: '12px 0', borderBottom: '1px solid var(--color-line)', listStyle: 'none' }}>
      <Stars value={rating.stars} size={15} />
      {rating.comment && <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{rating.comment}</p>}
      {meta && (
        <p className={ui.fieldHint} style={{ margin: '4px 0 0' }}>
          {meta}
        </p>
      )}
    </li>
  )
}

/** 相手のひとこと（自己紹介）。なければ何も出さない */
export function PartnerBio({ bio }: { bio?: string }) {
  if (!bio?.trim()) return null
  return <p style={{ margin: 0, padding: '10px var(--gutter)', fontSize: 14, lineHeight: 1.7, color: 'var(--color-text-sub)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', borderBottom: '1px solid var(--color-line)' }}>{bio}</p>
}

/** 相手の評価（平均と件数）と、最近の評価（最大5件。畳んでおき、押すと開く）。なければ「評価はまだありません」 */
export function PartnerRatings({ label, profile }: { label: string; profile: PublicProfile }) {
  const recent = profile.recent_ratings ?? []
  const head = (
    <>
      <span style={{ color: 'var(--color-text-sub)' }}>{label}</span>
      <span style={{ marginLeft: 'auto', color: 'var(--color-text)' }}>
        <RatingSummary avg={profile.rating_avg} count={profile.rating_count} />
      </span>
    </>
  )
  const box = { margin: '0 var(--gutter)', borderBottom: '1px solid var(--color-line)' }
  if (recent.length === 0)
    return (
      <div style={{ ...box, display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, fontSize: 15 }}>{head}</div>
    )
  return (
    <details className={ui.details} style={box}>
      <summary style={{ minHeight: 52, gap: 12, fontSize: 15 }} aria-label={`${label}${texts.common.gap}${t.recent}`}>
        {head}
      </summary>
      <ul style={{ margin: 0, padding: 0 }} aria-label={t.recent}>
        {recent.slice(0, 5).map((r, i) => (
          <RatingItem key={`${r.created_at ?? ''}-${i}`} rating={r} />
        ))}
      </ul>
    </details>
  )
}
