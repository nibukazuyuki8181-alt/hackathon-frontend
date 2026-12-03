import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listNotifications, markAllRead, type AppNotification } from '../api/notifications'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { AppHeader, Empty } from '../components/ui'
import { locale, texts } from '../texts'

const t = texts.notifications

/** お知らせ。開いたら既読にする */
export function NotificationsPage() {
  const [list, setList] = useState<AppNotification[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listNotifications().then(
      (l) => {
        setList(l)
        if (l.some((n) => !n.read)) void markAllRead().catch(() => {})
      },
      (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
    )
  }, [])

  return (
    <>
      <AppHeader title={t.title} back />
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list?.length === 0 && <Empty>{t.empty}</Empty>}
      {list?.map((n) => (
        <Link
          key={n.id}
          to={n.link}
          style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '16px var(--gutter)', color: 'var(--color-text)', textDecoration: 'none', borderBottom: '1px solid var(--color-line)' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!n.read && <span aria-label={t.unread} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-text)', flexShrink: 0 }} />}
            <AgentSays>{t.types[n.type] ?? n.type}</AgentSays>
          </span>
          <span style={{ fontSize: 10, color: 'var(--color-text-faint)', letterSpacing: '0.08em' }}>
            {new Date(n.created_at).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
          </span>
        </Link>
      ))}
    </>
  )
}
