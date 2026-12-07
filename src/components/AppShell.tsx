import { Suspense } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { AgentProvider } from '../agent/AgentProvider'
import { useAgent } from '../agent/AgentContext'
import { texts } from '../texts'
import { turnCounts } from '../lib/agentCards'
import { SELLS_TAB, WANTS_TAB } from '../lib/agentLinks'
import { AgentLoading } from './agent/Agent'
import { BotTabIcon, PersonTabIcon, SearchTabIcon, TagTabIcon } from './icons'
import { Logo } from './Logo'
import { ScrollArea } from './ScrollArea'
import styles from './AppShell.module.css'

/** side があるタブには、その側の「やること」の件数をバッジで出す */
const tabs = [
  { to: '/', label: texts.tabs.bot, icon: BotTabIcon, side: null },
  { to: WANTS_TAB, label: texts.tabs.wants, icon: SearchTabIcon, side: 'buy' },
  { to: SELLS_TAB, label: texts.tabs.sells, icon: TagTabIcon, side: 'sell' },
  { to: '/mypage', label: texts.tabs.mypage, icon: PersonTabIcon, side: null },
] as const

/** タブの先頭の画面ではないが、そのタブが選ばれた状態にする画面（使い方を聞く対話は「bot」の中） */
const UNDER: Record<string, string> = { '/ask': '/' }

/** エージェントの状況を数秒ごとに読み直す画面（右上の数と、やることリスト・お知らせに使う） */
const LIVE = ['/', WANTS_TAB, SELLS_TAB, '/mypage', '/todos', '/notifications']

/**
 * 探しもの・出品の詳細も、開いている間は裏の処理（相手探し・交渉）を進める。
 * 候補の金額がまとまるのを待つ人は、この画面を見ているため（1分ごとの処理だけだと、まとまるまで数分かかることがある）。
 */
const LIVE_DETAIL = /^\/(intents|items)\/\d+$/

const isLive = (pathname: string) => LIVE.includes(pathname) || LIVE_DETAIL.test(pathname)

/**
 * ログイン後の画面の外枠。スマホとタブレットでは下のタブ、PCでは左の縦メニュー（同じ4項目）。
 * 外枠は画面の高さに固定し、本文の領域だけをスクロールさせる。
 * 下のタブは、スクロールしない外枠の下端に浮かせたカプセル（position: fixed は使わない）。本文の下には、タブに隠れない分の余白を足す。
 * 下のタブは、タブの先頭の画面（bot・探す・売る・マイページ）でだけ出す。
 * 対話や確認などの画面は、上の「戻る」で戻る。
 */
export function AppShell() {
  const { pathname } = useLocation()
  const isTab = tabs.some((t) => t.to === pathname)
  return (
    <AgentProvider live={isLive(pathname)}>
      <div className={styles.shell} data-tabs={isTab}>
        <ScrollArea pullToRefresh>
          <main className={styles.content}>
            {/* タブ以外の画面は、開いたときに別のファイルから読む（App.tsx）。読んでいる間も外枠とタブは出したまま */}
            <Suspense fallback={<AgentLoading label={texts.common.loading} />}>
              <Outlet />
            </Suspense>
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
      <div className={styles.pill}>
        {tabs.map(({ to, label, icon: Icon, side }) => (
          <NavLink key={to} to={to} end className={styles.navLink} data-current={UNDER[pathname] === to || undefined}>
            {({ isActive }) => (
              <>
                <span className={styles.icon}>
                  <Icon filled={isActive || UNDER[pathname] === to} />
                  {side && turns[side] > 0 && <span className={styles.badge}>{turns[side]}</span>}
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
