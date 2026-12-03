import { NavLink, Outlet } from 'react-router'
import { texts } from '../texts'
import { CameraIcon, HomeIcon, PersonIcon, SearchPlusIcon } from './icons'
import { Logo } from './Logo'
import styles from './AppShell.module.css'

const tabs = [
  { to: '/', label: texts.tabs.home, icon: HomeIcon, end: true },
  { to: '/intents', label: texts.tabs.intents, icon: SearchPlusIcon, end: false },
  { to: '/items', label: texts.tabs.items, icon: CameraIcon, end: false },
  { to: '/mypage', label: texts.tabs.mypage, icon: PersonIcon, end: false },
] as const

/** ログイン後の画面の外枠。スマホでは下のタブ、PCでは左の縦メニューになる */
export function AppShell() {
  return (
    <div className={styles.shell}>
      <nav className={styles.nav} aria-label={texts.common.mainMenu}>
        <div className={styles.brand}>
          <Logo height={26} />
        </div>
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={styles.navLink}>
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>
      <main className={styles.main}>
        <div className={styles.content}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
