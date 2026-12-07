import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../api/client'
import { updateMe } from '../api/me'
import { useAuth, useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { BookIcon, ChevronIcon, DocumentIcon, GlobeIcon, HelpIcon, LogoutIcon, MailIcon, PersonIcon, ReceiptIcon, StarIcon, ThemeIcon } from '../components/icons'
import { RatingSummary } from '../components/Stars'
import { TopBar } from '../components/TopIcons'
import { Switch } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { getPrefs } from '../lib/prefs'
import { texts } from '../texts'
import styles from './MyPage.module.css'
import tab from './SideTabPage.module.css'

const t = texts.mypage
const LANG_NAMES = { ja: '日本語', en: 'English' } as const

/**
 * マイページ。上に大きめの丸いアイコン・名前・評価（中央そろえ）、その下に行を「取引」「設定」「サポート」のまとまりで並べ、最後にログアウト。
 * 行は左に線のアイコン、右に今の値と「›」。
 */
export function MyPage() {
  const me = useMe()
  const { logout, refresh } = useAuth()
  const [notify, setNotify] = useState(me.email_notify)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, dialog] = useConfirm()

  // 押した時点で切り替え、保存できなければ元に戻す
  const changeNotify = async (next: boolean) => {
    setNotify(next)
    setBusy(true)
    setError('')
    try {
      refresh(await updateMe({ email_notify: next }))
    } catch (e) {
      setNotify(!next)
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const askLogout = async () => {
    if (await confirm(t.logoutConfirm, { ok: t.logout })) await logout()
  }

  return (
    <div className={ui.page}>
      <TopBar roomy icons={false}>
        <h1 className={tab.h1}>{t.title}</h1>
      </TopBar>

      <section className={styles.profile}>
        <Avatar url={me.avatar_url} size={72} name={me.display_name} />
        <div className={styles.name}>
          {me.display_name}
          {me.is_demo && <span className={`${ui.tag} ${styles.demo}`}>{t.demoBadge}</span>}
        </div>
        <Link to="/mypage/ratings" className={styles.rating} aria-label={texts.rating.receivedTitle}>
          <RatingSummary avg={me.rating_avg} count={me.rating_count} />
          {texts.common.gap}›
        </Link>
      </section>

      <Group title={t.groups.trade}>
        <MenuRow icon={<ReceiptIcon />} label={t.orders} to="/orders" />
        <MenuRow icon={<StarIcon />} label={t.ratings} to="/mypage/ratings" />
      </Group>

      <Group title={t.groups.settings}>
        <MenuRow icon={<PersonIcon />} label={t.account} to="/mypage/settings/account" />
        <div className={styles.item}>
          <span className={styles.icon}>
            <MailIcon />
          </span>
          <span className={styles.label}>{t.emailNotify}</span>
          <Switch label={t.emailNotify} checked={notify} disabled={busy} onChange={(v) => void changeNotify(v)} />
        </div>
        {error && (
          <p className={ui.error} style={{ padding: '0 var(--gutter) 8px' }} role="alert">
            {error}
          </p>
        )}
        <MenuRow icon={<GlobeIcon />} label={t.language} value={LANG_NAMES[getPrefs().lang]} to="/mypage/settings/language" />
        <MenuRow icon={<ThemeIcon />} label={t.theme} value={texts.settings.themeNames[getPrefs().theme]} to="/mypage/settings/theme" />
      </Group>

      <Group title={t.groups.support}>
        <MenuRow icon={<BookIcon />} label={t.howTo} to="/guide" />
        <MenuRow icon={<HelpIcon size={22} />} label={t.help} to="/help" />
        <MenuRow icon={<DocumentIcon />} label={t.legal} to="/legal" />
      </Group>

      <div className={styles.group}>
        <button type="button" className={`${styles.item} ${styles.danger}`} onClick={() => void askLogout()}>
          <span className={styles.icon}>
            <LogoutIcon />
          </span>
          <span className={styles.label}>{t.logout}</span>
        </button>
      </div>
      {dialog}
    </div>
  )
}

/** 行のまとまり（上に小さな見出し、まとまりの間は区切り線） */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.group} aria-label={title}>
      <h2 className={styles.groupTitle}>{title}</h2>
      {children}
    </section>
  )
}

/** 1行: 左に線のアイコン、名前、右に今の値と「›」 */
function MenuRow({ icon, label, value, to }: { icon: ReactNode; label: string; value?: string; to: string }) {
  return (
    <Link to={to} className={styles.item}>
      <span className={styles.icon}>{icon}</span>
      <span className={styles.label}>{label}</span>
      {value && <span className={styles.value}>{value}</span>}
      <span className={styles.chevron}>
        <ChevronIcon />
      </span>
    </Link>
  )
}
