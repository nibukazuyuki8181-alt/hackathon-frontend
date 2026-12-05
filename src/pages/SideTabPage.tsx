import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import type { AgentSide } from '../api/agent'
import { AgentCircle, AgentLoading } from '../components/agent/Agent'
import { StatusRow, TodoCard } from '../components/AgentList'
import { PlusIcon } from '../components/icons'
import { TopBar } from '../components/TopIcons'
import { ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { sideView } from '../lib/agentCards'
import { texts } from '../texts'
import styles from './SideTabPage.module.css'

const t = texts.agent

/** 追加のボタンで開く、対話の入口 */
const ADD: Record<AgentSide, string> = { buy: '/want/new', sell: '/sell/new' }

/**
 * 「探す」（buy）・「売る」（sell）タブ。GET /me/agent の1回の返り値を side で分けて描く（読み直しは AgentProvider が数秒ごとに行う）。
 * 上に「やること」のカード、その下に残りを1行ずつ、いちばん下に追加のボタン。
 * お知らせは右上のアイコンから開く（ここでは出さず、既読にもしない）。
 */
function SideTab({ side }: { side: AgentSide }) {
  const { data, error, refreshError, reload } = useAgent()
  const s = t.tab[side]
  const view = data ? sideView(data, side) : null
  const add = (
    <Link to={ADD[side]} className={styles.add}>
      <PlusIcon size={18} />
      {s.add}
    </Link>
  )

  return (
    <div className={ui.page}>
      <TopBar>
        <h1 className={styles.h1}>{s.title}</h1>
      </TopBar>
      <p className={styles.lead}>{s.lead}</p>

      {!view && (error ? <ErrorState message={error} onRetry={() => void reload()} /> : <AgentLoading label={texts.common.loading} />)}
      {view && refreshError && <InlineNotice message={t.refreshFailed} onRetry={() => void reload()} />}

      {view && view.todos.length > 0 && (
        <section className={styles.todos} aria-labelledby={`todos-${side}`}>
          <h2 id={`todos-${side}`} className={styles.h2}>
            {t.todoTitle}
          </h2>
          {view.todos.map((c, i) => (
            <TodoCard key={`${c.turnKind}-${c.key}-${i}`} card={c} />
          ))}
        </section>
      )}

      {view && view.rows.length > 0 && (
        <section className={styles.list} aria-labelledby={`list-${side}`}>
          <h2 id={`list-${side}`} className={styles.h2}>
            {s.list}
          </h2>
          <ul className={styles.rows}>
            {view.rows.map((c) => (
              <li key={`${c.group}-${c.key}`}>
                <StatusRow card={c} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {view && view.todos.length === 0 && view.rows.length === 0 && (
        <section className={ui.state}>
          <AgentCircle size={72} />
          <h2 className={ui.stateTitle}>{s.emptyTitle}</h2>
          <p className={ui.stateBody}>{s.emptyBody}</p>
        </section>
      )}

      {view && <div className={styles.addBox}>{add}</div>}
    </div>
  )
}

export const WantsPage = () => <SideTab side="buy" />
export const SellsPage = () => <SideTab side="sell" />
