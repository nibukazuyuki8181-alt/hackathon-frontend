import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { sendPasswordResetEmail } from 'firebase/auth'
import { useAuth } from '../auth/AuthContext'
import { auth } from '../lib/firebase'
import { authErrorMessage } from '../auth/errors'
import type { Registration } from '../api/me'
import { Agent } from '../components/agent/Agent'
import { PasswordInput } from '../components/PasswordInput'
import { RegistrationFields } from '../components/RegistrationFields'
import { emptyRegistration, registrationError } from '../lib/registration'
import { Logo } from '../components/Logo'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './LoginPage.module.css'

const t = texts.login
const demoEmail = import.meta.env.VITE_DEMO_EMAIL as string | undefined
const demoPassword = import.meta.env.VITE_DEMO_PASSWORD as string | undefined

type Mode = 'login' | 'signup' | 'reset'

/** ログイン・会員登録。Firebase への登録が済んでニックネームが未登録なら、その入力だけを出す */
export function LoginPage() {
  const a = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [reg, setReg] = useState<Registration>(emptyRegistration)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetSent, setResetSent] = useState(false)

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

  const switchMode = (m: Mode) => {
    setMode(m)
    setError('')
    setResetSent(false)
  }

  if (a.status === 'needsProfile') {
    const onSubmit = (e: FormEvent) => {
      e.preventDefault()
      const err = registrationError(reg)
      if (err) return setError(err)
      void run(() => a.completeProfile(reg))
    }
    return (
      <div className={styles.page}>
        <AppHeader title={t.profileTitle} />
        <form className={`${styles.body} ${styles.form}`} onSubmit={onSubmit} noValidate>
          <p className={styles.tagline}>{t.profileLead}</p>
          <RegistrationFields value={reg} onChange={setReg} />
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

  // パスワードを忘れたとき: 登録したメールアドレスに、再設定のリンクを送る
  if (mode === 'reset') {
    const onReset = (e: FormEvent) => {
      e.preventDefault()
      if (!email.trim()) return setError(texts.errors.required)
      void run(async () => {
        await sendPasswordResetEmail(auth, email.trim())
        setResetSent(true)
      })
    }
    return (
      <div className={styles.page}>
        <AppHeader title={t.resetTitle} />
        <form className={`${styles.body} ${styles.form}`} onSubmit={onReset} noValidate>
          <p className={styles.tagline}>{t.resetLead}</p>
          <label className={ui.field}>
            {t.email}
            <input className={ui.input} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p className={ui.error}>{error}</p>}
          {resetSent && (
            <p className={ui.note} role="status" style={{ margin: 0, color: 'var(--color-text)' }}>
              {t.resetSent(email.trim())}
            </p>
          )}
          <button className={ui.button} disabled={busy}>
            {resetSent ? t.resetAgain : t.resetSubmit}
          </button>
          <button type="button" className={styles.linkButton} onClick={() => switchMode('login')}>
            {t.backToLogin}
          </button>
        </form>
      </div>
    )
  }

  const isSignup = mode === 'signup'
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email || !password) return setError(texts.errors.required)
    if (isSignup) {
      const err = registrationError(reg)
      if (err) return setError(err)
    }
    void run(() => (isSignup ? a.signup(email, password, reg) : a.login(email, password)))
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
            <PasswordInput
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {isSignup && <span className={ui.fieldHint}>{t.passwordHint}</span>}
          </label>
          {isSignup && <RegistrationFields value={reg} onChange={setReg} />}
          {error && <p className={ui.error}>{error}</p>}
          <button className={ui.button} disabled={busy}>
            {isSignup ? t.signupSubmit : t.submit}
          </button>
          {!isSignup && (
            <button type="button" className={styles.linkButton} onClick={() => switchMode('reset')}>
              {t.forgot}
            </button>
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
