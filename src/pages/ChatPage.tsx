import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { getConversation } from '../api/conversations'
import { AgentLoading } from '../components/agent/Agent'
import { Avatar } from '../components/Avatar'
import { ReportProblem } from '../components/ReportProblem'
import { MessageItems, ThreadComposer, ThreadSystem } from '../components/Thread'
import { AppHeader, ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { roleTab } from '../lib/agentLinks'
import { yen } from '../lib/format'
import { partnerOf, partnerPath } from '../lib/partner'
import { useResource } from '../lib/useResource'
import { useThread } from '../lib/useThread'
import { texts } from '../texts'
import styles from './ChatPage.module.css'

const t = texts.messages

/** メッセージ（当事者の2人だけ）。会話が変わったら、前の会話の状態を持ちこさないように作り直す */
export function ChatPage() {
  const { id } = useParams()
  return <Thread key={id} cid={Number(id)} />
}

function Thread({ cid }: { cid: number }) {
  const conv = useResource(() => getConversation(cid), [cid])
  const thread = useThread(cid)
  const { msgs, loadError, pollError } = thread
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [msgs.length])

  const c = conv.data
  if (!c)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo={roleTab()} />
        {conv.error ? <ErrorState message={conv.error} onRetry={() => void conv.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const partner = partnerOf(c, t.partnerFallback)
  return (
    <div className={ui.page}>
      <AppHeader
        title={t.partnerName(partner.name)}
        sub={[c.item.name, c.price ? yen(c.price) : '', t.stage[c.stage] ?? ''].filter(Boolean).join(texts.common.sep)}
        align="start"
        titleLink={{ to: partnerPath(c.id), label: t.toProfile(partner.name), before: <Avatar url={partner.avatarUrl} size={36} name={partner.name} /> }}
        back
        backTo={roleTab(c.role)}
        right={
          // 出品者は、売れるまで交渉の中身（金額）を見られないので、入口を出さない
          (c.role === 'buyer' || c.stage === 'ordered') && (
            <Link to={`/negotiations/${c.negotiation_id}`} className={styles.detail}>
              {t.detail}
            </Link>
          )
        }
      />
      {pollError && <InlineNotice message={pollError} />}
      <ol className={styles.list}>
        {loadError === null && <ThreadSystem>{texts.common.loading}</ThreadSystem>}
        {loadError && (
          <li>
            <InlineNotice message={loadError} onRetry={thread.retryFirst} />
          </li>
        )}
        {loadError === '' && msgs.length === 0 && <ThreadSystem>{t.none}</ThreadSystem>}
        <MessageItems msgs={msgs} />
        <li aria-hidden="true">
          <div ref={bottom} />
        </li>
      </ol>
      <div className={styles.report}>
        <ReportProblem targetType="conversation" targetId={c.id} />
      </div>
      {c.stage === 'closed' ? (
        <p className={ui.note} style={{ padding: '16px var(--gutter) 28px', textAlign: 'center', borderTop: '1px solid var(--color-line)' }} role="status">
          {t.closed}
        </p>
      ) : (
        <ThreadComposer thread={thread} />
      )}
    </div>
  )
}
