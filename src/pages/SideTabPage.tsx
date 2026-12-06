import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import type { AgentSide } from '../api/agent'
import { listMyIntents } from '../api/intents'
import { AgentCircle, AgentLoading } from '../components/agent/Agent'
import { StatusRow, TodoCard } from '../components/AgentList'
import { PlusIcon } from '../components/icons'
import { IntentEndedRow, IntentProgressRow } from '../components/IntentProgress'
import { TopBar } from '../components/TopIcons'
import { ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { sideView } from '../lib/agentCards'
import { type BotLine, sellBotLine, wantsBotLine } from '../lib/botLine'
import { wantsView } from '../lib/intentProgress'
import { useResource } from '../lib/useResource'
import { texts } from '../texts'
import styles from './SideTabPage.module.css'

const t = texts.agent

/** 追加のボタンで開く、対話の入口 */
const ADD: Record<AgentSide, string> = { buy: '/want/new', sell: '/sell/new' }

/**
 * 「売る」（sell）タブ（「探す」は下の WantsPage）。GET /me/agent の1回の返り値を side で分けて描く（読み直しは AgentProvider が数秒ごとに行う）。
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
      <TabHeader title={s.title} lead={s.lead} />
      {view && <BotBubble line={sellBotLine(view)} />}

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

/**
 * 「探す」タブ（案B 横のバー）。3つの区分で並べる:
 * 「候補が見つかりました」（金額がまとまった探しもの。やることと同じカード）／「進行中」（探しものごとに名前・状態・小さな5分割のバー）／「終わった探しもの」（購入した・止めている。薄い色）。
 * 受け取り・評価などほかのやることがあれば、候補の下に「やること」として出す（取引中のものは「進行中」の下に1行ずつ）。
 * やること・取引中は GET /me/agent（AgentProvider が読み直す）、進み具合は GET /me/intents（ここで数秒ごとに読み直す）から作る。
 */
export function WantsPage() {
  const agent = useAgent()
  const intents = useResource(listMyIntents, [], { pollMs: 8000 })
  const s = t.tab.buy
  const view = agent.data && intents.data ? wantsView(agent.data, intents.data) : null
  const error = agent.error || intents.error
  const retry = () => {
    if (agent.error) void agent.reload()
    if (intents.error) void intents.reload()
  }
  const refreshError = agent.refreshError || intents.refreshError
  const empty = view && view.found.length + view.todos.length + view.ongoing.length + view.trading.length + view.ended.length === 0

  return (
    <div className={ui.page}>
      <TabHeader title={s.title} lead={s.lead} />
      {view && <BotBubble line={wantsBotLine(view)} />}

      {!view && (error ? <ErrorState message={error} onRetry={retry} /> : <AgentLoading label={texts.common.loading} />)}
      {view && refreshError && <InlineNotice message={t.refreshFailed} onRetry={() => void Promise.all([agent.reload(), intents.reload()])} />}

      {view && view.found.length > 0 && (
        <section className={styles.todos} aria-labelledby="wants-found">
          <h2 id="wants-found" className={styles.h2}>
            {s.found}
            <span className={styles.count}>{view.found.length}</span>
          </h2>
          <div className={styles.group}>
            {view.found.map((c) => (
              <TodoCard key={c.key} card={c} />
            ))}
          </div>
        </section>
      )}

      {view && view.todos.length > 0 && (
        <section className={styles.todos} aria-labelledby="wants-todos">
          <h2 id="wants-todos" className={styles.h2}>
            {t.todoTitle}
          </h2>
          {view.todos.map((c, i) => (
            <TodoCard key={`${c.turnKind}-${c.key}-${i}`} card={c} />
          ))}
        </section>
      )}

      {view && view.ongoing.length + view.trading.length > 0 && (
        <section className={styles.list} aria-labelledby="wants-ongoing">
          <h2 id="wants-ongoing" className={styles.h2}>
            {s.ongoing}
            <span className={styles.count}>{view.ongoing.length + view.trading.length}</span>
          </h2>
          <ul className={styles.rows}>
            {view.ongoing.map((r) => (
              <li key={r.intent.id}>
                <IntentProgressRow intent={r.intent} progress={r.progress} />
              </li>
            ))}
            {view.trading.map((c) => (
              <li key={`${c.group}-${c.key}`}>
                <StatusRow card={c} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {view && view.ended.length > 0 && (
        <section className={styles.list} aria-labelledby="wants-ended">
          <h2 id="wants-ended" className={styles.h2}>
            {s.ended}
            <span className={styles.count}>{view.ended.length}</span>
          </h2>
          <ul className={styles.rows}>
            {view.ended.map((r) => (
              <li key={r.intent.id}>
                <IntentEndedRow intent={r.intent} progress={r.progress} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {empty && (
        <section className={ui.state}>
          <AgentCircle size={72} />
          <h2 className={ui.stateTitle}>{s.emptyTitle}</h2>
          <p className={ui.stateBody}>{s.emptyBody}</p>
        </section>
      )}

      {view && (
        <div className={styles.addBox}>
          <Link to={ADD.buy} className={styles.add}>
            <PlusIcon size={18} />
            {s.add}
          </Link>
        </div>
      )}
    </div>
  )
}
export const SellsPage = () => <SideTab side="sell" />

/**
 * 探す・売るの上の部分（12/6 案A）: いちばん上の段は右のアイコンだけ。その下に大きな見出しと説明の1行を、余白をとって置く
 */
function TabHeader({ title, lead }: { title: string; lead: string }) {
  return (
    <>
      <TopBar />
      <header className={styles.header}>
        <h1 className={styles.h1}>{title}</h1>
        <p className={styles.lead}>{lead}</p>
      </header>
    </>
  )
}

/** キャラクターがいまの様子をひとこと話す（12/6 案B）。話すことがなければ何も出さない */
function BotBubble({ line }: { line: BotLine | null }) {
  if (!line) return null
  const b = t.bot
  const { title, body } = (() => {
    switch (line.kind) {
      case 'found':
        return b.found(line.name, line.n)
      case 'searching':
      case 'listed':
      case 'turns':
        return b[line.kind](line.n)
      case 'negotiating':
        return b.negotiating(line.name, line.n)
      default:
        return b[line.kind](line.name)
    }
  })()
  return (
    <div className={styles.bot} role="status">
      <AgentCircle size={52} />
      <p className={styles.bubble}>
        <span className={styles.bubbleTitle}>{title}</span>
        <span className={styles.bubbleBody}>{body}</span>
      </p>
    </div>
  )
}
