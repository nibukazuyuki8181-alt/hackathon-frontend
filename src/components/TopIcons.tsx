import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { useMe } from '../auth/AuthContext'
import { todoCount } from '../lib/agentCards'
import { texts } from '../texts'
import { Avatar } from './Avatar'
import { BellIcon, ChecklistIcon } from './icons'
import styles from './TopIcons.module.css'

const t = texts.topIcons

/**
 * 右上の3つのアイコン（左から、やることリスト・お知らせ・アカウント）。
 * 数は GET /me/agent から: やることリストは your_turn（金額がまとまった候補は、探しものごとに1つと数える）、お知らせは notices（未読）の件数。
 */
export function TopIcons() {
  const me = useMe()
  const agent = useAgent().data
  const todos = todoCount(agent)
  const notices = agent?.notices.length ?? 0
  return (
    <nav className={styles.icons} aria-label={t.label}>
      <Link to="/todos" className={styles.icon} aria-label={t.todos(todos)}>
        <ChecklistIcon />
        {todos > 0 && <span className={styles.badge}>{todos}</span>}
      </Link>
      <Link to="/notifications" className={styles.icon} aria-label={t.notifications(notices)}>
        <BellIcon />
        {notices > 0 && <span className={styles.badge}>{notices}</span>}
      </Link>
      <Link to="/mypage" className={styles.icon} aria-label={t.account}>
        <Avatar url={me.avatar_url} size={30} name={me.display_name} />
      </Link>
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
