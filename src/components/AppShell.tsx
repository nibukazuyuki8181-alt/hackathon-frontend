import { NavLink, Outlet, useLocation } from 'react-router'
import { AgentProvider } from '../agent/AgentProvider'
import { useAgent } from '../agent/AgentContext'
import { texts } from '../texts'
import { turnCounts } from '../lib/agentCards'
import { SELLS_TAB, WANTS_TAB } from '../lib/agentLinks'
import { ChatIcon, PersonIcon, SearchIcon, TagIcon } from './icons'
import { Logo } from './Logo'
import { ScrollArea } from './ScrollArea'
import styles from './AppShell.module.css'

/** side があるタブには、その側の「やること」の件数をバッジで出す */
const tabs = [
  { to: '/', label: texts.tabs.chat, icon: ChatIcon, side: null },
  { to: WANTS_TAB, label: texts.tabs.wants, icon: SearchIcon, side: 'buy' },
  { to: SELLS_TAB, label: texts.tabs.sells, icon: TagIcon, side: 'sell' },
  { to: '/mypage', label: texts.tabs.mypage, icon: PersonIcon, side: null },
] as const

/** タブの先頭の画面ではないが、そのタブが選ばれた状態にする画面（使い方を聞く対話は「チャット」の中） */
const UNDER: Record<string, string> = { '/ask': '/' }

/** エージェントの状況を数秒ごとに読み直す画面（右上の数と、やることリスト・お知らせに使う） */
const LIVE = ['/', WANTS_TAB, SELLS_TAB, '/mypage', '/todos', '/notifications']

/**
 * ログイン後の画面の外枠。スマホとタブレットでは下のタブ、PCでは左の縦メニュー（同じ4項目）。
 * 外枠は画面の高さに固定し、本文の領域だけをスクロールさせる（下のタブは外枠の下の段）。
 * 下のタブは、タブの先頭の画面（チャット・探す・売る・マイページ）でだけ出す。
 * 対話や確認などの画面は、上の「戻る」で戻る。
 */
export function AppShell() {
  const { pathname } = useLocation()
  const isTab = tabs.some((t) => t.to === pathname)
  return (
    <AgentProvider live={LIVE.includes(pathname)}>
      <div className={styles.shell} data-tabs={isTab}>
        <ScrollArea>
          <main className={styles.content}>
            <Outlet />
          </main>
        </ScrollArea>
        <Nav />
      </div>
    </AgentProvider>
  )
}

function Nav() {
  const { pathname } = useLocation()
  const turns = turnCounts(useAgent().data)
  return (
    <nav className={styles.nav} aria-label={texts.common.mainMenu}>
      <div className={styles.brand}>
        <Logo height={24} />
      </div>
      {tabs.map(({ to, label, icon: Icon, side }) => (
        <NavLink key={to} to={to} end className={styles.navLink} data-current={UNDER[pathname] === to || undefined}>
          <span className={styles.icon}>
            <Icon size={22} />
            {side && turns[side] > 0 && <span className={styles.badge}>{turns[side]}</span>}
          </span>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
