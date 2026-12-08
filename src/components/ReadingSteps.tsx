import { useEffect, useState } from 'react'
import { READING_SLOW_MS, readingStep } from '../lib/readingSteps'
import { texts } from '../texts'
import styles from './chat.module.css'

const t = texts.sell

/** 時間を数える間隔 */
const TICK_MS = 500

/**
 * 写真の読み取りを待つ間の表示（12/8 案）。済んだ段階に印を付け、いま進めている段階を回し、まだの段階は薄く出す。
 * 15秒を過ぎたら「いつもより時間がかかっています」を添える。段階は待った時間に合わせて進める（lib/readingSteps.ts）。
 */
export function ReadingSteps({ uploading }: { uploading: boolean }) {
  // 経った時間（ミリ秒）。shown は表示してから、read は写真を送り終えて読み取りが始まってから
  const [ms, setMs] = useState({ shown: 0, read: 0 })
  useEffect(() => {
    const id = window.setInterval(() => setMs((m) => ({ shown: m.shown + TICK_MS, read: uploading ? 0 : m.read + TICK_MS })), TICK_MS)
    return () => window.clearInterval(id)
  }, [uploading])
  const cur = readingStep(uploading, ms.read)
  const slow = ms.shown >= READING_SLOW_MS
  return (
    <div className={styles.steps}>
      <ol className={styles.stepList}>
        {t.readingSteps.map((s, i) => {
          const state = i < cur ? 'done' : i === cur ? 'doing' : 'todo'
          return (
            <li key={s.done} className={styles.step} data-state={state} aria-current={state === 'doing' ? 'step' : undefined}>
              <span className={styles.stepMark} aria-hidden="true">
                {state === 'done' ? '✓' : ''}
              </span>
              {state === 'done' ? s.done : state === 'doing' ? `${s.doing}…` : s.doing}
            </li>
          )
        })}
      </ol>
      <p className={styles.visuallyHiddenStatus} role="status">
        {t.readingSteps[cur].doing}
      </p>
      {slow && <p className={styles.stepSlow}>{t.readingSlow}</p>}
    </div>
  )
}
