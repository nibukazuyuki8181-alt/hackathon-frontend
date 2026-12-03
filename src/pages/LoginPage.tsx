import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { authErrorMessage } from '../auth/errors'
import { Agent } from '../components/agent/Agent'
import { Logo } from '../components/Logo'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './LoginPage.module.css'

const t = texts.login
const demoEmail = import.meta.env.VITE_DEMO_EMAIL as string | undefined
const demoPassword = import.meta.env.VITE_DEMO_PASSWORD as string | undefined

type Mode = 'login' | 'signup'

/** ログイン・会員登録。Firebase への登録が済んでニックネームが未登録なら、その入力だけを出す */
export function LoginPage() {
  const a = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<void>) => {
    setError('')
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (a.status === 'needsProfile') {
    const onSubmit = (e: FormEvent) => {
      e.preventDefault()
      if (!name.trim()) return setError(texts.errors.required)
      void run(() => a.completeProfile(name.trim()))
    }
    return (
      <div className={styles.page}>
        <AppHeader title={t.profileTitle} />
        <form className={`${styles.body} ${styles.form}`} onSubmit={onSubmit} noValidate>
          <p className={styles.tagline}>{t.profileLead}</p>
          <label className={ui.field}>
            {t.displayName}
            <input className={ui.input} value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
            <span className={ui.fieldHint}>{t.displayNameHint}</span>
          </label>
          {error && <p className={ui.error}>{error}</p>}
          <button className={ui.button} disabled={busy}>
            {t.signupSubmit}
          </button>
          <button type="button" className={styles.linkButton} onClick={() => window.confirm(texts.mypage.logoutConfirm) && void a.logout()}>
            {texts.mypage.logout}
          </button>
        </form>
      </div>
    )
  }

  const isSignup = mode === 'signup'
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email || !password || (isSignup && !name.trim())) return setError(texts.errors.required)
    void run(() => (isSignup ? a.signup(email, password, name.trim()) : a.login(email, password)))
  }
  const switchMode = (m: Mode) => {
    setMode(m)
    setError('')
  }

  return (
    <div className={styles.page}>
      <AppHeader title={isSignup ? t.signupTitle : t.title} />
      <div className={styles.body}>
        <div className={styles.brand}>
          <Logo height={28} />
          <span role="img" aria-label={t.waiting}>
            <Agent size={48} blink />
          </span>
        </div>
        <p className={styles.tagline}>{texts.tagline}</p>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {isSignup && (
            <label className={ui.field}>
              {t.displayName}
              <input className={ui.input} value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
              <span className={ui.fieldHint}>{t.displayNameHint}</span>
            </label>
          )}
          <label className={ui.field}>
            {t.email}
            <input
              className={ui.input}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className={ui.field}>
            {t.password}
            <input
              className={ui.input}
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {isSignup && <span className={ui.fieldHint}>{t.passwordHint}</span>}
          </label>
          {error && <p className={ui.error}>{error}</p>}
          <button className={ui.button} disabled={busy}>
            {isSignup ? t.signupSubmit : t.submit}
          </button>
          {isSignup && (
            <p className={ui.note} style={{ margin: 0 }}>
              <Link to="/legal/terms">{texts.legal.terms}</Link>と<Link to="/legal/privacy">{texts.legal.privacy}</Link>
              {t.agree}
            </p>
          )}
        </form>

        <div className={styles.divider}>{isSignup ? t.haveAccount : t.firstTime}</div>
        <button
          type="button"
          className={ui.buttonOutline}
          onClick={() => switchMode(isSignup ? 'login' : 'signup')}
        >
          {isSignup ? t.toLogin : t.toSignup}
        </button>

        {demoEmail && demoPassword && !isSignup && (
          <div className={styles.demo}>
            <button
              type="button"
              className={styles.linkButton}
              disabled={busy}
              onClick={() => void run(() => a.login(demoEmail, demoPassword))}
            >
              {t.demo}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
