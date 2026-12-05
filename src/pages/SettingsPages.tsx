import { useState, type FormEvent } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import { errorMessage } from '../api/client'
import { updateMe, type Personal } from '../api/me'
import { useAuth, useMe } from '../auth/AuthContext'
import { PasswordInput } from '../components/PasswordInput'
import { AppHeader, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { auth } from '../lib/firebase'
import { getPrefs, setPrefs, type Theme } from '../lib/prefs'
import { texts } from '../texts'

const t = texts.settings
const demoEmail = (import.meta.env.VITE_DEMO_EMAIL as string | undefined)?.toLowerCase()

/** アカウント: メールアドレス、プロフィール、住所、支払い方法、取引の履歴、本人の情報、パスワードの変更 */
export function AccountSettingsPage() {
  const me = useMe()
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
      <AppHeader title={t.account} back backTo="/mypage" />
      <div className={ui.section} style={{ gap: 4, paddingTop: 24, paddingBottom: 8 }}>
        <span className={ui.note}>{t.email}</span>
        <span>{me.email}</span>
      </div>
      {me.bio && (
        <div className={ui.section} style={{ gap: 4, paddingTop: 8, paddingBottom: 16 }}>
          <span className={ui.note}>{texts.profile.bio}</span>
          <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.7 }}>{me.bio}</span>
        </div>
      )}
      <Row label={t.profile} to="/mypage/profile" />
      <Row label={t.address} to="/mypage/address" />
      <Row label={t.payment} to="/mypage/payment" />
      <Row label={t.orders} to="/orders" />
      <PersonalSection />
      <SectionBand>{t.password}</SectionBand>
      {shared ? (
        <p className={ui.note} style={{ padding: '8px var(--gutter)' }}>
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
      <div style={{ height: 32 }} />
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
      setMessage(errorMessage(err))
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
        <p className={ui.note}>
          {r.nameHint}
        </p>
        {message && (
          <p className={ui.note} role="status">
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

/** 言語の名前は、それぞれの言語で書く（今の言語が読めなくても選べるように） */
const LANGS = [
  ['ja', '日本語'],
  ['en', 'English'],
] as const

/** 言語: 表示の言語（端末に保存）と、お知らせのメールの言語（アカウントに保存） */
export function LanguageSettingsPage() {
  const me = useMe()
  const { refresh } = useAuth()
  const [notifyLang, setNotifyLang] = useState(me.notify_lang)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const changeLang = (lang: 'ja' | 'en') => {
    if (lang === getPrefs().lang) return
    setPrefs({ lang })
    // 文言は起動時に選ぶので、読み直して切り替える
    window.location.reload()
  }
  // 押した時点で切り替え、保存できなければ元に戻す
  const changeNotifyLang = async (next: 'ja' | 'en') => {
    const before = notifyLang
    setNotifyLang(next)
    setBusy(true)
    setMessage('')
    try {
      refresh(await updateMe({ notify_lang: next }))
      setMessage(t.saved)
    } catch (err) {
      setNotifyLang(before)
      setMessage(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AppHeader title={t.languageTitle} back backTo="/mypage" />
      <div className={ui.section} style={{ paddingTop: 24 }}>
        <label className={ui.field}>
          {t.language}
          <select className={ui.select} value={getPrefs().lang} onChange={(e) => changeLang(e.target.value as 'ja' | 'en')}>
            {LANGS.map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
          <span className={ui.fieldHint}>{t.languageNote}</span>
        </label>
        <label className={ui.field}>
          {t.notifyLang}
          <select className={ui.select} value={notifyLang} disabled={busy} onChange={(e) => void changeNotifyLang(e.target.value as 'ja' | 'en')}>
            {LANGS.map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
          <span className={ui.fieldHint}>{t.notifyLangNote}</span>
        </label>
        <p className={ui.note} role="status">
          {message}
        </p>
      </div>
    </>
  )
}

const THEMES: readonly Theme[] = ['dark', 'light', 'system']

/** 画面の色: ダーク・白・端末の設定に合わせる（端末に保存。選ぶとその場で切り替わる） */
export function ThemeSettingsPage() {
  const [theme, setTheme] = useState(getPrefs().theme)
  const change = (next: Theme) => {
    setTheme(next)
    setPrefs({ theme: next })
  }
  return (
    <>
      <AppHeader title={t.themeTitle} back backTo="/mypage" />
      <div className={ui.section} style={{ paddingTop: 24 }}>
        <label className={ui.field}>
          {t.theme}
          <select className={ui.select} value={theme} onChange={(e) => change(e.target.value as Theme)}>
            {THEMES.map((k) => (
              <option key={k} value={k}>
                {t.themeNames[k]}
              </option>
            ))}
          </select>
          <span className={ui.fieldHint}>{t.themeNote}</span>
        </label>
      </div>
    </>
  )
}
