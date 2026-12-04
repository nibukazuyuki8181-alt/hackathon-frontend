import { useState } from 'react'
import { errorMessage } from '../api/client'
import { updateMe } from '../api/me'
import { useAuth, useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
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
      <h1 className={ui.visuallyHidden}>{t.title}</h1>
      <section style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '28px var(--gutter) 12px' }}>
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
          <div className={ui.note} style={{ marginTop: 2 }}>
            {me.email}
          </div>
        </div>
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
