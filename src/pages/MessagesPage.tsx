import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listConversations, type Conversation } from '../api/conversations'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts'
import { tr } from '../lib/tr'

const t = texts.messages

/** メッセージの一覧（金額がまとまった相手との会話） */
export function MessagesPage() {
  const [list, setList] = useState<Conversation[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    listConversations().then(setList, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])
  return (
    <>
      <AppHeader title={t.title} back />
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list?.length === 0 && <Empty>{t.empty}</Empty>}
      {list?.map((c) => (
        <Link key={c.id} to={`/messages/${c.id}`} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px var(--gutter)', color: 'var(--color-text)', textDecoration: 'none' }}>
          {c.item.image_url ? <img className={ui.thumb} src={c.item.image_url} alt="" /> : <span className={ui.thumb} />}
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 14, letterSpacing: '0.06em', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              {tr(c.partner_name)}
              <span style={{ fontSize: 10, color: 'var(--color-text-sub)', flexShrink: 0 }}>{t.stage[c.stage]}</span>
            </span>
            <span style={{ fontSize: 11, color: 'var(--color-text-sub)', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
              {c.last ? c.last.body : `${c.item.name}${texts.common.gap}${t.none}`}
            </span>
          </span>
        </Link>
      ))}
    </>
  )
}
