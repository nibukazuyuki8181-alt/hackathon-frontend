import { useAgent } from '../agent/AgentContext'
import { AgentLoading } from '../components/agent/Agent'
import { TodoCard } from '../components/AgentList'
import { AppHeader, Empty, ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { todoCards } from '../lib/agentCards'
import { texts } from '../texts'

const t = texts.todos

/** やることリスト。GET /me/agent の your_turn（金額がまとまった候補は、探しものごとに1枚）を、「探す」「売る」タブと同じカード（ボタン1つ）で、両方の側をまとめて並べる */
export function TodosPage() {
  const { data, error, refreshError, reload } = useAgent()
  const cards = data ? todoCards(data) : null
  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back />
      {!data && (error ? <ErrorState message={error} onRetry={() => void reload()} /> : <AgentLoading label={texts.common.loading} />)}
      {data && refreshError && <InlineNotice message={texts.agent.refreshFailed} onRetry={() => void reload()} />}
      {cards && cards.length === 0 && <Empty>{t.empty}</Empty>}
      {cards && cards.length > 0 && (
        <section className={ui.section} style={{ gap: 10 }}>
          {cards.map((c, i) => (
            <TodoCard key={`${c.turnKind}-${c.key}-${i}`} card={c} />
          ))}
        </section>
      )}
    </div>
  )
}
