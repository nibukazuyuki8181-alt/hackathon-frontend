import { useState, type FormEvent } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import { ApiError } from '../api/client'
import type { NegotiationStyle } from '../api/items'
import { updateMe, type Personal } from '../api/me'
import { useAuth, useMe } from '../auth/AuthContext'
import { PasswordInput } from '../components/PasswordInput'
import { AppHeader, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { auth } from '../lib/firebase'
import { setPrefs, usePrefs } from '../lib/prefs'
import { texts } from '../texts'

const t = texts.settings
const STYLES = Object.keys(texts.styles) as NegotiationStyle[]
const demoEmail = (import.meta.env.VITE_DEMO_EMAIL as string | undefined)?.toLowerCase()

/** アカウント設定: メールアドレス、プロフィール、パスワードの変更、ログアウト */
export function AccountSettingsPage() {
  const me = useMe()
  const { logout } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const shared = me.is_demo || (!!demoEmail && me.email.toLowerCase() === demoEmail)

  const change = async (e: FormEvent) => {
    e.preventDefault()
    setMessage('')
    if (next.length < 6) return setMessage(t.passwordWeak)
    const user = auth.currentUser
    if (!user?.email) return setMessage(texts.errors.unknown)
    setBusy(true)
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current))
      await updatePassword(user, next)
      setCurrent('')
      setNext('')
      setMessage(t.passwordChanged)
    } catch (err) {
      const code = (err as { code?: string }).code ?? ''
      setMessage(
        code.includes('wrong-password') || code.includes('invalid-credential')
          ? t.passwordWrong
          : code.includes('weak-password')
            ? t.passwordWeak
            : texts.errors.unknown,
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AppHeader title={t.account} back />
      <div className={ui.section} style={{ gap: 8, paddingTop: 24, borderBottom: '1px solid var(--color-line)' }}>
        <span className={ui.note} style={{ margin: 0 }}>
          {t.email}
        </span>
        <span style={{ overflowWrap: 'anywhere' }}>{me.email}</span>
      </div>
      <Row label={t.profile} to="/mypage/profile" />
      <PersonalSection />
      <SectionBand>{t.password}</SectionBand>
      {shared ? (
        <p className={ui.note} style={{ padding: '16px var(--gutter)' }}>
          {t.demoLocked}
        </p>
      ) : (
        <form className={ui.section} onSubmit={change} noValidate>
          <label className={ui.field}>
            {t.currentPassword}
            <PasswordInput autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label className={ui.field}>
            {t.newPassword}
            <PasswordInput autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          {message && (
            <p className={ui.note} role="status">
              {message}
            </p>
          )}
          <button type="submit" className={ui.buttonOutline} disabled={busy || !current || !next}>
            {t.changePassword}
          </button>
        </form>
      )}
      <SectionBand>{texts.mypage.account}</SectionBand>
      <Row label={texts.mypage.logout} onClick={() => window.confirm(texts.mypage.logoutConfirm) && void logout()} />
    </>
  )
}

/** 本人の情報（氏名・フリガナ・生年月日）。取引の相手には見えない */
function PersonalSection() {
  const me = useMe()
  const { refresh } = useAuth()
  const [p, setP] = useState<Personal>({
    family_name: me.family_name,
    given_name: me.given_name,
    family_kana: me.family_kana,
    given_kana: me.given_kana,
    birth_date: me.birth_date,
  })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof Personal) => (e: { target: HTMLInputElement }) => setP({ ...p, [k]: e.target.value })
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      refresh(await updateMe({ personal: p }))
      setMessage(t.saved)
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }
  const r = texts.register
  return (
    <>
      <SectionBand>{t.personal}</SectionBand>
      <form className={ui.section} onSubmit={save} noValidate>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16 }}>
          <label className={ui.field}>
            {r.family}
            <input className={ui.input} value={p.family_name} onChange={set('family_name')} maxLength={30} autoComplete="family-name" />
          </label>
          <label className={ui.field}>
            {r.given}
            <input className={ui.input} value={p.given_name} onChange={set('given_name')} maxLength={30} autoComplete="given-name" />
          </label>
          <label className={ui.field}>
            {r.familyKana}
            <input className={ui.input} value={p.family_kana} onChange={set('family_kana')} maxLength={30} />
          </label>
          <label className={ui.field}>
            {r.givenKana}
            <input className={ui.input} value={p.given_kana} onChange={set('given_kana')} maxLength={30} />
          </label>
        </div>
        <label className={ui.field}>
          {r.birth}
          <input className={ui.input} type="date" value={p.birth_date} onChange={set('birth_date')} min="1900-01-01" autoComplete="bday" />
        </label>
        <p className={ui.note} style={{ margin: 0 }}>
          {r.nameHint}
        </p>
        {message && (
          <p className={ui.note} role="status" style={{ margin: 0 }}>
            {message}
          </p>
        )}
        <button type="submit" className={ui.buttonOutline} disabled={busy}>
          {t.savePersonal}
        </button>
      </form>
    </>
  )
}

/**
 * アカウントに保存する設定を1つ変える。押した時点で画面を切り替え、保存できなければ元に戻す。
 * メール通知（お知らせ・機能設定）と通知の言語（環境設定）で使う。
 */
function useMeSetting<K extends 'email_notify' | 'notify_lang'>(key: K) {
  const me = useMe()
  const { refresh } = useAuth()
  const [value, setValue] = useState(me[key])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const change = async (next: typeof value) => {
    const before = value
    setValue(next)
    setBusy(true)
    setMessage('')
    try {
      refresh(await updateMe({ [key]: next }))
      setMessage(t.saved)
    } catch (err) {
      setValue(before)
      setMessage(err instanceof ApiError ? err.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }
  return { value, change, message, busy }
}

function Status({ message }: { message: string }) {
  if (!message) return null
  return (
    <p className={ui.note} style={{ padding: '8px var(--gutter)' }} role="status">
      {message}
    </p>
  )
}

/** メールでも知らせるか（お知らせと機能設定の両方に置く。保存先は同じ） */
function EmailNotifyToggle() {
  const { value, change, message, busy } = useMeSetting('email_notify')
  return (
    <>
      <label className={ui.row}>
        <span>{t.emailNotify}</span>
        <input type="checkbox" className={ui.toggle} checked={value} disabled={busy} onChange={(e) => void change(e.target.checked)} />
      </label>
      <p className={ui.note} style={{ padding: '8px var(--gutter)' }}>
        {t.emailNotifyNote}
      </p>
      <Status message={message} />
    </>
  )
}

/** お知らせ: メールでも知らせるか（サーバーに保存） */
export function NotificationSettingsPage() {
  return (
    <>
      <AppHeader title={t.notifications} back />
      <p className={ui.note} style={{ padding: '24px var(--gutter) 8px' }}>
        {t.notifyLead}
      </p>
      <EmailNotifyToggle />
    </>
  )
}

/** 機能設定: メール通知（サーバーに保存）と、この端末の使い勝手 */
export function FeatureSettingsPage() {
  const prefs = usePrefs()
  return (
    <>
      <AppHeader title={t.features} back />
      <SectionBand>{t.notifySection}</SectionBand>
      <EmailNotifyToggle />
      <SectionBand>{t.listingSection}</SectionBand>
      <div className={ui.section}>
        <label className={ui.field}>
          {t.defaultStyle}
          <select className={ui.select} value={prefs.defaultStyle} onChange={(e) => setPrefs({ defaultStyle: e.target.value as NegotiationStyle })}>
            {STYLES.map((s) => (
              <option key={s} value={s}>
                {texts.styles[s].label}
              </option>
            ))}
          </select>
        </label>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.defaultStyleNote}
        </p>
      </div>
      <label className={ui.row}>
        <span>{t.labelHint}</span>
        <input type="checkbox" className={ui.toggle} checked={prefs.labelHint} onChange={(e) => setPrefs({ labelHint: e.target.checked })} />
      </label>
      <p className={ui.note} style={{ padding: '8px var(--gutter)' }}>
        {t.labelHintNote}
      </p>
      <p className={ui.note} style={{ padding: '16px var(--gutter)' }}>
        {t.deviceNote}
      </p>
    </>
  )
}

/** 言語の名前は、それぞれの言語で書く（今の言語が読めなくても選べるように） */
const LANGS = [
  ['ja', '日本語'],
  ['en', 'English'],
] as const

/** 環境設定: 画面表示（端末に保存）、言語（端末に保存）、通知の言語（アカウントに保存） */
export function DisplaySettingsPage() {
  const prefs = usePrefs()
  const notify = useMeSetting('notify_lang')
  const changeLang = (lang: 'ja' | 'en') => {
    setPrefs({ lang })
    // 文言は起動時に選ぶので、読み直して切り替える
    window.location.reload()
  }
  return (
    <>
      <AppHeader title={t.display} back />
      <SectionBand>{t.screenSection}</SectionBand>
      <div className={ui.section}>
        <label className={ui.field}>
          {t.motion}
          <select className={ui.select} value={prefs.motion} onChange={(e) => setPrefs({ motion: e.target.value as 'auto' | 'reduce' })}>
            <option value="auto">{t.motionAuto}</option>
            <option value="reduce">{t.motionReduce}</option>
          </select>
        </label>
        <label className={ui.field}>
          {t.textSize}
          <select className={ui.select} value={prefs.textSize} onChange={(e) => setPrefs({ textSize: e.target.value as 'normal' | 'large' })}>
            <option value="normal">{t.textNormal}</option>
            <option value="large">{t.textLarge}</option>
          </select>
        </label>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.deviceNote}
        </p>
      </div>

      <SectionBand>{t.languageSection}</SectionBand>
      <div className={ui.section}>
        <label className={ui.field}>
          {t.language}
          <select className={ui.select} value={prefs.lang} onChange={(e) => changeLang(e.target.value as 'ja' | 'en')}>
            {LANGS.map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.languageNote}
        </p>
        <label className={ui.field}>
          {t.notifyLang}
          <select className={ui.select} value={notify.value} disabled={notify.busy} onChange={(e) => void notify.change(e.target.value as 'ja' | 'en')}>
            {LANGS.map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.notifyLangNote}
        </p>
      </div>
      <Status message={notify.message} />
    </>
  )
}
