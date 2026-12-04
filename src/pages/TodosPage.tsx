import { useAgent } from '../agent/AgentContext'
import { AgentLoading } from '../components/agent/Agent'
import { AgentCard } from '../components/AgentCard'
import { AppHeader, Empty, ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { turnCard } from '../lib/agentCards'
import { texts } from '../texts'

const t = texts.todos

/** やることリスト。GET /me/agent の your_turn を、エージェントタブと同じカード（ボタン1つ）で並べる */
export function TodosPage() {
  const { data, error, refreshError, reload } = useAgent()
  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back />
      {!data && (error ? <ErrorState message={error} onRetry={() => void reload()} /> : <AgentLoading label={texts.common.loading} />)}
      {data && refreshError && <InlineNotice message={texts.agent.refreshFailed} onRetry={() => void reload()} />}
      {data && data.your_turn.length === 0 && <Empty>{t.empty}</Empty>}
      {data && data.your_turn.length > 0 && (
        <section className={ui.section} style={{ gap: 10 }}>
          {data.your_turn.map((turn, i) => {
            const card = turnCard(turn, i)
            return <AgentCard key={`${turn.kind}-${card.key}-${i}`} card={card} />
          })}
        </section>
      )}
    </div>
  )
}
