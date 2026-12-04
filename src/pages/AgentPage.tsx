import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { AgentCircle, AgentLoading } from '../components/agent/Agent'
import { AgentCard } from '../components/AgentCard'
import { TopBar } from '../components/TopIcons'
import { ErrorState, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { buildCards, countCards } from '../lib/agentCards'
import { texts } from '../texts'
import styles from './AgentPage.module.css'

const t = texts.agent

/**
 * エージェントタブ。GET /me/agent の1回の返り値だけで描く（読み直しは AgentProvider が数秒ごとに行う）。
 * 上に数字3つ（確認すること・進行中・相手を探している）、その下に、1つの商品・1つの探しものにつき1枚のカード。
 * お知らせは右上のアイコンから開く（ここでは出さず、既読にもしない）。
 */
export function AgentPage() {
  const { data, error, refreshError, reload } = useAgent()
  const cards = data ? buildCards(data) : []
  const counts = countCards(cards)

  return (
    <div className={ui.page}>
      <TopBar>
        <h1 className={styles.h1}>{t.title}</h1>
      </TopBar>
      <p className={styles.lead}>{t.lead}</p>

      {!data && (error ? <ErrorState message={error} onRetry={() => void reload()} /> : <AgentLoading label={texts.common.loading} />)}
      {data && refreshError && <InlineNotice message={t.refreshFailed} onRetry={() => void reload()} />}

      {data && cards.length > 0 && (
        <>
          <dl className={styles.counts}>
            {(['turn', 'progress', 'searching'] as const).map((k) => (
              <div key={k} className={styles.count} data-on={k === 'turn' && counts.turn > 0}>
                <dt>{t.counts[k]}</dt>
                <dd>{counts[k]}</dd>
              </div>
            ))}
          </dl>
          <section className={styles.cards}>
            {cards.map((c) => (
              <AgentCard key={`${c.group}-${c.key}`} card={c} />
            ))}
          </section>
        </>
      )}

      {data && cards.length === 0 && (
        <section className={ui.state}>
          <AgentCircle size={72} />
          <h2 className={ui.stateTitle}>{t.emptyTitle}</h2>
          <p className={ui.stateBody}>{t.emptyBody}</p>
          <div className={styles.emptyActions}>
            <Link to="/want/new" className={ui.buttonSmall}>
              {texts.home.want}
            </Link>
            <Link to="/sell/new" className={ui.buttonSmall}>
              {texts.home.sell}
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}
