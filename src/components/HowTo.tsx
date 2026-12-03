import { texts } from '../texts/ja'
import { Agent } from './agent/Agent'
import styles from './HowTo.module.css'

const t = texts.top

/** 使い方のいちばん上の図: 出品した商品と探しものが、道の両側から近づいて金額を相談し、あなたは最後に確かめるだけ */
export function HowDiagram() {
  return (
    <figure className={styles.diagram} aria-label={t.diagramLabel}>
      <div className={styles.road}>
        <div className={styles.side}>
          <Agent size={44} tone="dark" />
          <span className={styles.who}>{t.diagram.item}</span>
          <span className={styles.whoSub}>{t.diagram.itemSub}</span>
        </div>
        <div className={styles.middle}>
          <span className={styles.talk}>{t.diagram.talk}</span>
          <svg className={styles.arrows} viewBox="0 0 120 24" aria-hidden="true">
            <path d="M4 8h112M108 3l8 5-8 5" fill="none" stroke="currentColor" strokeWidth="1" />
            <path d="M116 18H4M12 13l-8 5 8 5" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
          <span className={styles.secret}>{t.diagram.secret}</span>
        </div>
        <div className={styles.side}>
          <Agent size={44} flip />
          <span className={styles.who}>{t.diagram.intent}</span>
          <span className={styles.whoSub}>{t.diagram.intentSub}</span>
        </div>
      </div>
      <div className={styles.you}>
        <StepIcon name="check" />
        <span>{t.diagram.you}</span>
      </div>
    </figure>
  )
}

/** 手順の線画 */
export function StepIcon({ name }: { name: string }) {
  const p = { width: 40, height: 40, viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', strokeWidth: 1.1, 'aria-hidden': true }
  switch (name) {
    case 'camera':
      return (
        <svg {...p}>
          <path d="M6 13h6l3-4h10l3 4h6v18H6z" />
          <circle cx="20" cy="21" r="6" />
        </svg>
      )
    case 'yen':
      return (
        <svg {...p}>
          <path d="M6 10h20l8 10-8 10H6z" />
          <path d="M13 14l4 5 4-5M17 19v8M13 21h8M13 24h8" />
        </svg>
      )
    case 'walk':
      return (
        <svg {...p}>
          <path d="M4 32h32" strokeDasharray="3 3" />
          <path d="M14 10a6 6 0 0 1 12 0v8h-4v-2a6 6 0 0 1-8-6z" />
          <path d="M18 18v8M22 18l2 8M28 6l4-2M30 10h4" />
        </svg>
      )
    case 'pen':
      return (
        <svg {...p}>
          <path d="M8 6h18v28H8zM12 12h10M12 17h10M12 22h6" />
          <path d="M30 14l4 4-10 10-5 1 1-5z" />
        </svg>
      )
    case 'search':
      return (
        <svg {...p}>
          <circle cx="17" cy="17" r="9" />
          <path d="M24 24l9 9" />
          <path d="M4 36h32" strokeDasharray="3 3" />
        </svg>
      )
    case 'check':
      return (
        <svg {...p}>
          <rect x="6" y="6" width="28" height="28" />
          <path d="M12 20l6 6 10-12" />
        </svg>
      )
    case 'box':
      return (
        <svg {...p}>
          <path d="M6 14l14-7 14 7v16l-14 7-14-7z" />
          <path d="M6 14l14 7 14-7M20 21v16" />
          <path d="M28 4l1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L25 6.3l2-.3z" />
        </svg>
      )
    default:
      return null
  }
}
