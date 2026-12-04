import { NavLink, Outlet, useLocation } from 'react-router'
import { AgentProvider } from '../agent/AgentProvider'
import { useAgent } from '../agent/AgentContext'
import { texts } from '../texts'
import { AgentTabIcon, HomeIcon, PersonIcon } from './icons'
import { Logo } from './Logo'
import styles from './AppShell.module.css'

const tabs = [
  { to: '/', label: texts.tabs.home, icon: HomeIcon },
  { to: '/agent', label: texts.tabs.agent, icon: AgentTabIcon },
  { to: '/mypage', label: texts.tabs.mypage, icon: PersonIcon },
] as const

/**
 * ログイン後の画面の外枠。スマホとタブレットでは下のタブ、PCでは左の縦メニュー（同じ3項目）。
 * 下のタブは、タブの先頭の画面（ホーム・エージェント・マイページ）でだけ出す。
 * 対話や確認などの画面は、上の「戻る」で戻る。
 */
export function AppShell() {
  const { pathname } = useLocation()
  const isTab = tabs.some((t) => t.to === pathname)
  return (
    <AgentProvider live={pathname === '/' || pathname === '/agent'}>
      <div className={styles.shell} data-tabs={isTab}>
        <Nav />
        <main className={styles.main}>
          <div className={styles.content}>
            <Outlet />
          </div>
        </main>
      </div>
    </AgentProvider>
  )
}

function Nav() {
  const turns = useAgent().data?.your_turn.length ?? 0
  return (
    <nav className={styles.nav} aria-label={texts.common.mainMenu}>
      <div className={styles.brand}>
        <Logo height={24} />
      </div>
      {tabs.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end className={styles.navLink}>
          <span className={styles.icon}>
            <Icon />
            {to === '/agent' && turns > 0 && <span className={styles.badge}>{turns}</span>}
          </span>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
