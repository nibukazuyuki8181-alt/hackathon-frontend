import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import type { AgentNotice, AgentSide, AgentTurn } from '../api/agent'
import { markAllRead } from '../api/notifications'
import { AgentCircle, AgentLoading } from '../components/agent/Agent'
import { ErrorState, InlineNotice, Thumb } from '../components/ui'
import ui from '../components/ui.module.css'
import { noticeLink, ownLink, turnLink } from '../lib/agentLinks'
import { dateTime, yen } from '../lib/format'
import { texts } from '../texts'
import styles from './AgentPage.module.css'

const t = texts.agent

/**
 * エージェントタブ。GET /me/agent の1回の返り値だけで描く（読み直しは AgentProvider が数秒ごとに行う）。
 * 上から、お知らせ → あなたの番 → 金額を相談中 → 相手を探している。何もなければ、はじめ方を出す。
 */
export function AgentPage() {
  const { data, error, refreshError, reload } = useAgent()
  const notices = useNotices(data?.notices)

  if (!data)
    return (
      <div className={ui.page}>
        <Heading />
        {error ? <ErrorState message={error} onRetry={() => void reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const empty = notices.list.length + data.your_turn.length + data.negotiating.length + data.trading.length + data.searching.length === 0
  return (
    <div className={ui.page}>
      <Heading />
      {refreshError && <InlineNotice message={t.refreshFailed} onRetry={() => void reload()} />}

      {notices.list.length > 0 && (
        <section className={styles.notices} aria-label={t.notices}>
          {notices.list.map((n) => (
            <Notice key={n.id} notice={n} onClose={() => notices.dismiss(n.id)} />
          ))}
        </section>
      )}

      {data.your_turn.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.h2}>
            {t.yourTurn}
            <span className={styles.count}>{data.your_turn.length}</span>
          </h2>
          {data.your_turn.map((turn, i) => (
            <TurnCard key={`${turn.kind}-${turn.order_id ?? turn.negotiation_id ?? turn.item_id ?? turn.intent_id ?? i}`} turn={turn} />
          ))}
        </section>
      )}

      {data.negotiating.length > 0 && (
        <section className={styles.list}>
          <h2 className={styles.h2}>
            {t.negotiating}
            <span className={styles.countPlain}>{data.negotiating.length}</span>
          </h2>
          {data.negotiating.map((n, i) => (
            <Link key={`${n.negotiation_id ?? i}-${n.side}`} to={ownLink(n)} className={styles.row}>
              <SideTag side={n.side} />
              <span className={styles.rowTitle}>{n.title}</span>
              <span className={styles.rowSub}>{t.round(n.round, n.max_rounds)}</span>
            </Link>
          ))}
        </section>
      )}

      {data.trading.length > 0 && (
        <section className={styles.list}>
          <h2 className={styles.h2}>
            {t.trading}
            <span className={styles.countPlain}>{data.trading.length}</span>
          </h2>
          {data.trading.map((x, i) => (
            <Link key={`${x.order_id ?? i}-${x.side}`} to={x.order_id ? `/orders/${x.order_id}` : ownLink(x)} className={styles.row}>
              <SideTag side={x.side} />
              <span className={styles.rowTitle}>{x.title}</span>
              <span className={styles.rowSub}>{t.tradingState[x.state] ?? t.tradingOther}</span>
            </Link>
          ))}
        </section>
      )}

      {data.searching.length > 0 && (
        <section className={styles.list}>
          <h2 className={styles.h2}>
            {t.searching}
            <span className={styles.countPlain}>{data.searching.length}</span>
          </h2>
          {data.searching.map((s, i) => (
            <Link key={`${s.side}-${s.item_id ?? s.intent_id ?? i}`} to={ownLink(s)} className={styles.row}>
              <SideTag side={s.side} />
              <span className={styles.rowTitle}>{s.title}</span>
              {s.has_request ? <span className={ui.pill}>{t.hasRequest}</span> : s.paused ? <span className={styles.rowSub}>{t.paused}</span> : <span className={styles.chevron}>›</span>}
            </Link>
          ))}
        </section>
      )}

      {empty && (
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

function Heading() {
  return (
    <header className={styles.header}>
      <h1 className={styles.h1}>{t.title}</h1>
      <p className={styles.lead}>{t.lead}</p>
    </header>
  )
}

const SideTag = ({ side }: { side: AgentSide }) => <span className={ui.tag}>{t.side[side] ?? side}</span>

/**
 * 未読のお知らせ。画面に出したら既読にする（POST /notifications/read）が、
 * このタブを開いている間は、出したものを消さずに残す（閉じるボタンで消せる）。
 */
function useNotices(incoming: AgentNotice[] | undefined) {
  const [seen, setSeen] = useState<AgentNotice[]>([])
  const [dismissed, setDismissed] = useState<number[]>([])
  const marked = useRef(new Set<number>())

  useEffect(() => {
    if (!incoming || incoming.length === 0) return
    const fresh = incoming.filter((n) => !marked.current.has(n.id))
    if (fresh.length === 0) return
    fresh.forEach((n) => marked.current.add(n.id))
    setSeen((prev) => [...fresh, ...prev].sort((a, b) => b.id - a.id).slice(0, 10))
    // 既読にできなくても、次に開いたときにまた出るだけなので、画面には出さない
    void markAllRead().catch(() => fresh.forEach((n) => marked.current.delete(n.id)))
  }, [incoming])

  return {
    list: seen.filter((n) => !dismissed.includes(n.id)),
    dismiss: (id: number) => setDismissed((d) => [...d, id]),
  }
}

function Notice({ notice, onClose }: { notice: AgentNotice; onClose: () => void }) {
  const def = t.noticeTypes[notice.type]
  const text = def ? def.text(notice.title) : t.noticeOther
  const sub = def?.sub || (notice.type === 'message' || !def ? notice.title : '')
  return (
    <div className={styles.notice}>
      <Link to={noticeLink(notice)} className={styles.noticeBody}>
        {notice.type === 'message' && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" />
          </svg>
        )}
        <span>
          {text}
          {sub && <small>{sub}</small>}
        </span>
      </Link>
      <button type="button" className={styles.noticeClose} aria-label={t.closeNotice} onClick={onClose}>
        ×
      </button>
    </div>
  )
}

function TurnCard({ turn }: { turn: AgentTurn }) {
  const def = t.turn[turn.kind] ?? t.turnOther
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <Thumb url={turn.image_url} />
        <div className={styles.cardText}>
          <div className={styles.cardTitle}>
            <SideTag side={turn.side} />
            <span>{turn.title}</span>
          </div>
          <div className={styles.cardSay} data-kind={turn.kind}>
            {def.say}
          </div>
          {turn.deadline && <div className={styles.cardDeadline}>{t.deadline(dateTime(turn.deadline))}</div>}
        </div>
        {turn.price != null && <span className={styles.cardPrice}>{yen(turn.price)}</span>}
      </div>
      <Link to={turnLink(turn)} className={ui.buttonCard}>
        {def.action}
      </Link>
    </article>
  )
}
