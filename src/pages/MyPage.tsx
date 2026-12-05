import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../api/client'
import { updateMe } from '../api/me'
import { useAuth, useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { RatingSummary } from '../components/Stars'
import { TopBar } from '../components/TopIcons'
import { Row, Switch } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { getPrefs } from '../lib/prefs'
import { texts } from '../texts'

const t = texts.mypage
const LANG_NAMES = { ja: '日本語', en: 'English' } as const

/** マイページ: アカウント、メールでも知らせる、言語、使い方、ヘルプ、規約、ログアウト */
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
      <TopBar>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, lineHeight: 1.4 }}>{t.title}</h1>
      </TopBar>
      <section style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px var(--gutter) 12px' }}>
        <Avatar url={me.avatar_url} size={56} name={me.display_name} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.4 }}>
            {me.display_name}
            {me.is_demo && (
              <span className={ui.tag} style={{ marginLeft: 8, verticalAlign: 'middle' }}>
                {t.demoBadge}
              </span>
            )}
          </div>
          <Link to="/mypage/ratings" className={ui.note} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, marginBlock: -8 }} aria-label={texts.rating.receivedTitle}>
            <RatingSummary avg={me.rating_avg} count={me.rating_count} />
            {texts.common.gap}›
          </Link>
          <div className={ui.note}>{me.email}</div>
        </div>
      </section>
      <section style={{ padding: '0 var(--gutter) 12px' }}>
        {me.bio && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{me.bio}</p>}
        <Link to="/mypage/profile" className={ui.note} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
          {me.bio ? t.bioEdit : t.bioAdd}
          {texts.common.gap}›
        </Link>
      </section>

      <Row label={t.account} to="/mypage/settings/account" />
      <div className={ui.row} style={{ padding: 0 }}>
        <span>{t.emailNotify}</span>
        <Switch label={t.emailNotify} checked={notify} disabled={busy} onChange={(v) => void changeNotify(v)} />
      </div>
      {error && (
        <p className={ui.error} style={{ padding: '8px var(--gutter) 0' }} role="alert">
          {error}
        </p>
      )}
      <Row label={t.language} value={LANG_NAMES[getPrefs().lang]} to="/mypage/settings/language" />
      <Row label={t.howTo} to="/guide" />
      <Row label={t.help} to="/help" />
      <Row label={t.legal} to="/legal" />
      <button type="button" className={ui.rowDanger} onClick={() => void askLogout()}>
        {t.logout}
      </button>
      {dialog}
    </div>
  )
}
