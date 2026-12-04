import { Link } from 'react-router'
import { STEP_COUNT, stepState, type AgentCard as Card } from '../lib/agentCards'
import { dateTime, yen } from '../lib/format'
import { texts } from '../texts'
import { Thumb } from './ui'
import ui from './ui.module.css'
import styles from './AgentCard.module.css'

const t = texts.agent

/** いまの状況の1文（商品・探しものが主語） */
function statusText(c: Card): string {
  if (c.status === 'negotiating') return t.status.negotiating(c.round?.now ?? 0, c.round?.max ?? 0)
  if (c.status === 'cancelAsked') return t.status.cancelAsked
  if (c.status === 'cancelWaiting') return t.status.cancelWaiting
  return t.status[c.side]?.[c.status] ?? t.status.other
}

/**
 * 1つの商品・1つの探しものにつき1枚のカード。5段階の進み具合のバーと、いまの状況の1文。
 * あなたの番のカードだけ、「あなたの番」の印・期限・ボタン1つが付く。ほかのカードは、押すと詳細を開く。
 */
export function AgentCard({ card }: { card: Card }) {
  const steps = t.steps[card.side] ?? t.steps.sell
  const turn = card.turnKind !== null
  const body = (
    <>
      <div className={styles.head}>
        <Thumb url={card.imageUrl} />
        <div className={styles.text}>
          <div className={styles.tags}>
            <span className={ui.tag}>{t.side[card.side] ?? card.side}</span>
            {turn && <span className={styles.turnBadge}>{t.yourTurn}</span>}
            {card.hasRequest && !turn && <span className={ui.pill}>{t.hasRequest}</span>}
          </div>
          <div className={styles.title}>{card.title}</div>
        </div>
        {card.price != null && <span className={styles.price}>{yen(card.price)}</span>}
      </div>

      {card.step !== null && (
        <ol className={styles.steps} aria-label={t.progressLabel(steps[card.step - 1] ?? t.allDone)}>
          {Array.from({ length: STEP_COUNT }, (_, i) => {
            const state = stepState(card.step ?? 0, i)
            return (
              <li key={i} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
                {steps[i]}
              </li>
            )
          })}
        </ol>
      )}

      <p className={styles.status}>{statusText(card)}</p>
      {turn && card.deadline && <p className={styles.deadline}>{t.deadline(dateTime(card.deadline))}</p>}
    </>
  )

  if (turn)
    return (
      <article className={styles.card} data-turn="true">
        {body}
        <Link to={card.link} className={ui.buttonCard}>
          {t.turn[card.turnKind ?? ''] ?? t.turnOther}
        </Link>
      </article>
    )
  return (
    <Link to={card.link} className={styles.card}>
      {body}
    </Link>
  )
}
