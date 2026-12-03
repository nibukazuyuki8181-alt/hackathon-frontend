import { useEffect, useState } from 'react'
import { getStreet, type StreetEvent, type StreetKind } from '../api/home'
import { Agent, AgentLoading } from '../components/agent/Agent'
import { ashiatoText } from '../lib/ashiato'
import { AppHeader, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './AshiatoPage.module.css'

const t = texts.ashiato
const FILTERS: { key: string; kinds: StreetKind[] | null }[] = [
  { key: 'all', kinds: null },
  { key: 'out', kinds: ['item_listed', 'intent_listed'] },
  { key: 'met', kinds: ['met'] },
  { key: 'done', kinds: ['agreed', 'completed'] },
]

/** 経過した時間で「いま」「1時間以内」「きょう」「それより前」に分ける */
function groupOf(at: string, now: number): string {
  const min = (now - new Date(at).getTime()) / 60000
  if (min < 10) return t.groups.now
  if (min < 60) return t.groups.hour
  if (new Date(at).toDateString() === new Date(now).toDateString()) return t.groups.today
  return t.groups.before
}

/** 足あと（アプリ全体の出来事）。だれの取引か・商品名・金額は出さない */
export function AshiatoPage() {
  const [list, setList] = useState<StreetEvent[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [now] = useState(() => Date.now())
  useEffect(() => {
    getStreet(100).then(setList, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])
  const kinds = FILTERS.find((f) => f.key === filter)?.kinds
  // 見出し（いま・1時間以内…）は、その区切りの最初の行にだけ付ける
  const shown = (list ?? [])
    .filter((e) => !kinds || kinds.includes(e.kind))
    .map((e, i, arr) => {
      const group = groupOf(e.at, now)
      return { e, group, head: i === 0 || groupOf(arr[i - 1].at, now) !== group }
    })
  return (
    <>
      <AppHeader title={t.title} back />
      <p className={ui.note} style={{ padding: '24px var(--gutter) 16px', margin: 0 }}>
        {t.lead}
      </p>
      <div role="group" aria-label={t.filterLabel} className={styles.chips}>
        {FILTERS.map((f) => (
          <button key={f.key} type="button" className={styles.chip} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
            {t.filters[f.key]}
          </button>
        ))}
      </div>
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list && shown.length === 0 && <Empty>{t.empty}</Empty>}
      <ol className={styles.list}>
        {shown.map(({ e, group, head }, i) => {
          return (
            <li key={`${e.at}-${i}`}>
              {head && <div className={styles.group}>{group}</div>}
              <div className={styles.ev}>
                <span className={styles.ico}>
                  <Agent size={22} />
                </span>
                <span className={styles.text}>{ashiatoText(e)}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}
