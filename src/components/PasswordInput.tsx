import { useState, type InputHTMLAttributes } from 'react'
import { texts } from '../texts/ja'
import ui from './ui.module.css'

/** パスワードの欄。目のボタンを押すと、入力した文字を見られる */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [show, setShow] = useState(false)
  return (
    <span className={ui.passwordBox}>
      <input {...props} className={ui.input} type={show ? 'text' : 'password'} />
      <button type="button" className={ui.eyeButton} aria-label={show ? texts.login.hidePassword : texts.login.showPassword} aria-pressed={show} onClick={() => setShow((v) => !v)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {show && <path d="M4 20L20 4" />}
        </svg>
      </button>
    </span>
  )
}
