import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMyIntents, type OwnIntent } from '../api/intents'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { AppHeader, BottomAction, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { texts } from '../texts/ja'

const t = texts.intents

/** 探しものの一覧 */
export function IntentsPage() {
  const [list, setList] = useState<OwnIntent[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listMyIntents().then(setList, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  return (
    <>
      <AppHeader title={t.title} />
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list?.length === 0 && <Empty>{t.empty}</Empty>}
      {list?.map((it) => (
        <Link
          key={it.id}
          to={`/intents/${it.id}`}
          style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '16px var(--gutter)', color: 'var(--color-text)', textDecoration: 'none' }}
        >
          <span style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
            <span style={{ fontSize: 14, letterSpacing: '0.06em' }}>{it.conditions.summary || it.original_text}</span>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 13, flexShrink: 0 }}>{yen(it.max_price)}</span>
          </span>
          <AgentSays busy={it.status === 'active' || it.status === 'negotiating'}>{t.status[it.status]}</AgentSays>
        </Link>
      ))}
      <BottomAction>
        <Link to="/intents/new" className={ui.button}>
          {t.add}
        </Link>
      </BottomAction>
    </>
  )
}
