import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { useMe } from '../auth/AuthContext'
import { todoCount } from '../lib/agentCards'
import { noticeTracker } from '../lib/noticePop'
import { texts } from '../texts'
import { Agent } from './agent/Agent'
import { Avatar } from './Avatar'
import { BellIcon, ChecklistIcon } from './icons'
import styles from './TopIcons.module.css'

const t = texts.topIcons

/** 吹き出しを出しておく時間 */
const POP_MS = 4000

/**
 * 右上の3つのアイコン（左から、やることリスト・お知らせ・アカウント）。
 * 数は GET /me/agent から: やることリストは your_turn（金額がまとまった候補は、探しものごとに1つと数える）、お知らせは notices（未読）の件数。
 */
export function TopIcons() {
  const me = useMe()
  const agent = useAgent().data
  const todos = todoCount(agent)
  const notices = agent?.notices.length ?? 0
  // 開いている間に新しいお知らせが届いたら、ベルから「新しいお知らせ N件」の吹き出しを4秒ほど出す（12/8 案C）
  const [pop, setPop] = useState<{ n: number; key: number } | null>(null)
  useEffect(() => {
    if (!agent) return
    const n = noticeTracker.arrived(me.id, agent.notices.map((x) => x.id))
    if (n === 0) return
    // eslint-disable-next-line react/set-state-in-effect
    setPop((p) => ({ n, key: (p?.key ?? 0) + 1 }))
  }, [agent, me.id])
  useEffect(() => {
    if (!pop) return
    const id = window.setTimeout(() => setPop(null), POP_MS)
    return () => window.clearTimeout(id)
  }, [pop])
  return (
    <nav className={styles.icons} aria-label={t.label}>
      <Link to="/todos" className={styles.icon} aria-label={t.todos(todos)}>
        <ChecklistIcon />
        {todos > 0 && <span className={styles.badge}>{todos}</span>}
      </Link>
      <Link to="/notifications" className={styles.icon} data-ring={pop ? '' : undefined} aria-label={t.notifications(notices)}>
        <BellIcon />
        {notices > 0 && <span className={styles.badge}>{notices}</span>}
      </Link>
      <Link to="/mypage" className={styles.icon} aria-label={t.account}>
        <Avatar url={me.avatar_url} size={30} name={me.display_name} />
      </Link>
      <div className={styles.popArea} aria-live="polite">
        {pop && (
          <Link key={pop.key} to="/notifications" className={styles.pop} onClick={() => setPop(null)}>
            <span className={styles.popFace} aria-hidden="true">
              <Agent size={20} variant="solid" />
            </span>
            {t.arrived(pop.n)}
          </Link>
        )}
      </div>
    </nav>
  )
}

/**
 * タブの先頭の画面（bot・探す・売る・マイページ）のいちばん上の帯。左に任意の中身、右に3つのアイコン。
 * roomy は、見出しを置く画面（探す・売る・マイページ）用に上の余白を広げる（bot は広げない）
 */
export function TopBar({ children, roomy = false, icons = true }: { children?: ReactNode; roomy?: boolean; icons?: boolean }) {
  return (
    <div className={roomy ? styles.barRoomy : styles.bar}>
      <div className={styles.left}>{children}</div>
      {/* icons=false: 右上のアイコン（やること・お知らせ・プロフィール）を出さない（マイページ。12/7） */}
      {icons && <TopIcons />}
    </div>
  )
}
