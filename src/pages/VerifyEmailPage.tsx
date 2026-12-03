import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { authErrorMessage } from '../auth/errors'
import { Agent } from '../components/agent/Agent'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'

const t = texts.verify

/** メールアドレスの確認待ち。届いたメールのリンクを開いてから「確認しました」を押す */
export function VerifyEmailPage() {
  const a = useAuth()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const email = a.status === 'needsVerification' ? a.firebaseUser.email : ''

  const act = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMessage('')
    try {
      await fn()
    } catch (e) {
      setMessage(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto', minHeight: '100vh' }}>
      <AppHeader title={t.title} />
      <div className={ui.section} style={{ alignItems: 'center', textAlign: 'center', paddingTop: 48 }}>
        <Agent size={56} blink />
        <p style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 18, letterSpacing: '0.1em', lineHeight: 1.8 }}>{t.headline}</p>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.lead(email ?? '')}
        </p>
        {message && (
          <p className={ui.note} role="status" style={{ margin: 0, color: 'var(--color-text)' }}>
            {message}
          </p>
        )}
        <button
          type="button"
          className={ui.button}
          disabled={busy}
          onClick={() =>
            void act(async () => {
              if (!(await a.checkVerified())) setMessage(t.notYet)
            })
          }
        >
          {t.done}
        </button>
        <button
          type="button"
          className={ui.buttonOutline}
          disabled={busy}
          onClick={() =>
            void act(async () => {
              await a.resendVerification()
              setMessage(t.resent)
            })
          }
        >
          {t.resend}
        </button>
        <p className={ui.note} style={{ margin: 0 }}>
          {t.spam}
        </p>
        <button type="button" className={ui.buttonOutline} style={{ border: 'none' }} onClick={() => window.confirm(texts.mypage.logoutConfirm) && void a.logout()}>
          {texts.mypage.logout}
        </button>
      </div>
    </div>
  )
}
