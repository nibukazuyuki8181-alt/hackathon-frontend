import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { StreetEvent } from '../api/home'
import { ashiatoText } from '../lib/ashiato'
import { texts } from '../texts/ja'
import { Agent } from './agent/Agent'
import styles from './Ashiato.module.css'

const t = texts.ashiato

/**
 * ホームの「足あと」: 点線の道をキャラクターたちが行き来し、下の1行がアプリ全体の出来事を4秒ごとに切り替えて伝える。
 * 端末やアプリの設定で動きを減らしているときは、動きと切り替えを止めて最新の1件だけ出す。
 */
export function Ashiato({ events }: { events: StreetEvent[] }) {
  const [i, setI] = useState(0)
  const count = Math.min(events.length, 8)
  useEffect(() => {
    if (count < 2) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce'
    if (still) return
    const id = window.setInterval(() => setI((x) => (x + 1) % count), 4000)
    return () => window.clearInterval(id)
  }, [count])
  const current = count > 0 ? events[i % count] : null

  return (
    <section className={styles.wrap} aria-label={t.title}>
      <div className={styles.head}>
        <span className={styles.title}>{t.title}</span>
        <Link to="/ashiato" className={styles.all}>
          {t.all}
        </Link>
      </div>
      <div className={styles.road} role="img" aria-label={t.roadLabel}>
        <span className={styles.line} />
        <span className={`${styles.walker} ${styles.w1}`}>
          <Agent size={26} className={styles.bob} />
        </span>
        <span className={`${styles.walker} ${styles.w2}`}>
          <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
            <Agent size={22} className={styles.bob} />
          </span>
        </span>
        <span className={`${styles.walker} ${styles.w3}`}>
          <svg width="18" height="13" viewBox="0 0 22 16" aria-hidden="true" className={styles.box}>
            <rect x="1" y="1" width="20" height="14" fill="#fff" stroke="#000" />
            <line x1="1" y1="6" x2="21" y2="6" stroke="#000" />
          </svg>
          <Agent size={24} className={styles.bob} />
        </span>
      </div>
      <p className={styles.tick} role="status" key={i}>
        {current ? ashiatoText(current) : t.empty}
      </p>
    </section>
  )
}
