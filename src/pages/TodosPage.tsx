import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listTodos, type Todo } from '../api/drafts'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty } from '../components/ui'
import { locale, texts } from '../texts'
import styles from './TodosPage.module.css'

const t = texts.todos

/** やることリスト。承認待ち・発送待ち・下書きを、片付ける画面へのリンクで並べる */
export function TodosPage() {
  const [list, setList] = useState<Todo[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    listTodos().then(setList, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])
  const date = (s: string) => new Date(s).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  return (
    <>
      <AppHeader title={t.title} back />
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list?.length === 0 && <Empty>{t.empty}</Empty>}
      {list?.map((x) => (
        <Link key={`${x.kind}-${x.ref_id}`} to={x.link} className={styles.row}>
          <span className={styles.kind}>{t.kinds[x.kind]}</span>
          <span className={styles.body}>
            <span className={styles.title}>{t.action[x.kind](x.title || t.untitled)}</span>
            <span className={styles.sub}>{x.deadline ? t.deadline(date(x.deadline)) : date(x.at)}</span>
          </span>
          <span className={styles.chev}>›</span>
        </Link>
      ))}
    </>
  )
}
