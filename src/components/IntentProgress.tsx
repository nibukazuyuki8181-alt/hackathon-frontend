import { Link } from 'react-router'
import type { OwnIntent } from '../api/intents'
import { type IntentProgress, intentTitle, stepFills } from '../lib/intentProgress'
import { texts } from '../texts'
import { Agent } from './agent/Agent'
import { ChevronIcon } from './icons'
import styles from './IntentProgress.module.css'

const t = texts.want.progress

/** いまの状態の文（詳細のカードの1行目。読み上げにも使う） */
const progressText = (p: IntentProgress) => t.text[p.phase](p.count)

/** 5つに分かれたバー。済んだ段は塗り、いまの段は半分だけ塗る */
function Bar({ progress, size }: { progress: IntentProgress; size: 'lg' | 'sm' }) {
  const fills = stepFills(progress)
  const cls = size === 'lg' ? styles.barLg : styles.barSm
  return (
    <span className={cls}>
      {fills.map((f, i) => (
        <span key={i} className={styles.seg} data-fill={f} />
      ))}
    </span>
  )
}

/**
 * 探しものの詳細の上部: 5段のバー（条件・探す・確かめる・相談・候補）と、その下にキャラクターつきのカードで、いまの状況。
 * 止めているときはバーを出さず、カードだけ。
 */
export function IntentProgressPanel({ progress }: { progress: IntentProgress }) {
  const text = progressText(progress)
  const sub = t.sub[progress.phase]
  return (
    <div className={styles.panel}>
      {progress.step > 0 && (
        <div className={styles.steps}>
          <div role="img" aria-label={t.label(progress.step, text)}>
            <Bar progress={progress} size="lg" />
          </div>
          <div className={styles.labels} aria-hidden="true">
            {t.steps.map((name, i) => {
              const n = i + 1
              const state = progress.phase === 'fulfilled' || n < progress.step ? 'done' : n === progress.step ? 'now' : 'todo'
              return (
                <span key={name} className={styles.label} data-state={state}>
                  {name}
                </span>
              )
            })}
          </div>
        </div>
      )}
      <div className={styles.card}>
        <Agent size={28} />
        <div className={styles.cardText}>
          <div className={styles.cardTitle}>{text}</div>
          {sub && <div className={styles.cardSub}>{sub}</div>}
        </div>
      </div>
      {progress.active && <p className={styles.note}>{t.note}</p>}
    </div>
  )
}

/** 探すタブの「進行中」の1行: 名前・状態の一言・小さな5分割のバー。押すと詳細を開く */
export function IntentProgressRow({ intent, progress }: { intent: OwnIntent; progress: IntentProgress }) {
  return (
    <Link to={`/intents/${intent.id}`} className={styles.row}>
      <span className={styles.rowTop}>
        <span className={styles.rowName}>{intentTitle(intent)}</span>
        <span className={styles.rowStatus}>{t.row[progress.phase](progress.count)}</span>
        <span className={styles.rowChevron}>
          <ChevronIcon />
        </span>
      </span>
      <span className={styles.rowBar} aria-hidden="true">
        <Bar progress={progress} size="sm" />
      </span>
    </Link>
  )
}

/** 探すタブの「終わった探しもの」の1行（薄い色）: 名前と、購入しました・止めています */
export function IntentEndedRow({ intent, progress }: { intent: OwnIntent; progress: IntentProgress }) {
  return (
    <Link to={`/intents/${intent.id}`} className={styles.ended}>
      <span className={styles.rowName}>{intentTitle(intent)}</span>
      <span className={styles.endedStatus}>{t.row[progress.phase](progress.count)}</span>
    </Link>
  )
}
