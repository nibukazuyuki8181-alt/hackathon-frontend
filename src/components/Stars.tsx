import { texts } from '../texts/ja'

const t = texts.rating

/** 星の数を ★☆ で表す（読み上げでは「星4」） */
export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  const full = Math.round(value)
  return (
    <span role="img" aria-label={t.starsLabel(value)} style={{ fontSize: size, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>
      {'★'.repeat(full)}
      <span style={{ color: 'var(--color-line-strong)', opacity: 0.25 }}>{'★'.repeat(5 - full)}</span>
    </span>
  )
}

/** 受けた評価の平均と数（「★4.8（12件）」）。評価がなければ「評価はまだありません」 */
export function RatingSummary({ avg, count }: { avg: number; count: number }) {
  if (count === 0) return <span>{t.none}</span>
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <Stars value={avg} size={11} />
      <span>{t.summary(avg, count)}</span>
    </span>
  )
}

/** 星1〜5を選ぶ */
export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <span role="radiogroup" aria-label={t.choose} style={{ display: 'inline-flex', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={t.starsLabel(n)}
          onClick={() => onChange(n)}
          style={{
            width: 40,
            height: 40,
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: 24,
            color: 'var(--color-text)',
            opacity: n <= value ? 1 : 0.2,
          }}
        >
          ★
        </button>
      ))}
    </span>
  )
}
