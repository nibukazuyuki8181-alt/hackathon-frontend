import { useState } from 'react'
import { texts } from '../texts'
import { GlobeIcon } from './icons'
import styles from './ProductFacts.module.css'

/** 最初に見せる項目の数。残りは「続きを読む」で開く */
const SHOW = 2

/** 下調べの文（「・」や「- 」で始まる箇条書き）を、1項目ずつに分ける。空の行は捨てる */
export function factLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[・•\-*]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
}

/**
 * 候補の詳細の「この商品について」（12/7 案B）。下調べでまとめた製品・作品の公開情報を、出品者の説明とは別の枠で出す。
 * 最初は2項目だけ見せ、残りは「続きを読む」で開く。特定できなかった商品（空）は何も出さない。
 */
export function ProductFacts({ text }: { text?: string }) {
  const [open, setOpen] = useState(false)
  const lines = factLines(text ?? '')
  if (lines.length === 0) return null
  const t = texts.purchase.facts
  const shown = open ? lines : lines.slice(0, SHOW)
  const rest = lines.length - SHOW
  return (
    <section className={styles.box} aria-labelledby="product-facts">
      <h2 id="product-facts" className={styles.title}>
        <GlobeIcon size={16} />
        {t.title}
        <span className={styles.badge}>{t.badge}</span>
      </h2>
      <ul className={styles.list}>
        {shown.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      {rest > 0 && (
        <button type="button" className={styles.more} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t.less : t.more(rest)}
        </button>
      )}
      <p className={styles.note}>{t.note}</p>
    </section>
  )
}
