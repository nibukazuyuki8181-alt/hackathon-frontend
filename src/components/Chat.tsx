import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { texts } from '../texts'
import { Agent } from './agent/Agent'
import { SendIcon } from './icons'
import styles from './chat.module.css'

/** 対話の画面の本文（読みやすい幅で中央に置く）。中身が増えたら、いちばん下が見えるように送る */
export function ChatLog({ children, watch }: { children: ReactNode; watch: unknown }) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [watch])
  return (
    <div className={styles.log}>
      {children}
      <div ref={end} />
    </div>
  )
}

/** エージェントの発言。上に小さなキャラクターと名前、本文は右に余白をあける */
export function AgentSay({ children }: { children: ReactNode }) {
  return (
    <div className={styles.agent}>
      <div className={styles.agentName}>
        <Agent size={22} />
        {texts.agent.name}
      </div>
      <div className={styles.agentBody}>{children}</div>
    </div>
  )
}

/** 利用者の発言（右寄せの明るい吹き出し） */
export function UserSay({ children, before }: { children: ReactNode; before?: ReactNode }) {
  return (
    <div className={styles.user}>
      {before}
      <div className={styles.bubble}>{children}</div>
    </div>
  )
}

/** 「…しています」の表示（緑の3つの点と文） */
export function Thinking({ children }: { children: ReactNode }) {
  return (
    <div className={styles.thinking} role="status">
      <span className={styles.dots} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {children}
    </div>
  )
}

/** 発言の中に横に並べるボタン */
export function SayActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>
}

/**
 * 画面の下に止める入力欄（inline なら、ページの途中に置く）。onSend が false を返したとき（送れなかったとき）は、書いた文を残す。
 * left には、写真を足すボタンなどを置ける。
 */
export function Composer({
  placeholder,
  label,
  disabled,
  onSend,
  left,
  above,
  below,
  maxLength = 1000,
  autoFocus,
  initialText = '',
  inline,
}: {
  placeholder: string
  label: string
  disabled?: boolean
  onSend: (text: string) => boolean | void | Promise<boolean | void>
  left?: ReactNode
  above?: ReactNode
  below?: ReactNode
  maxLength?: number
  autoFocus?: boolean
  /** 初めから入れておく文（送れなかった文を戻すとき） */
  initialText?: string
  /** ページの途中に置く（画面の下に止めない） */
  inline?: boolean
}) {
  const [text, setText] = useState(initialText)
  const [sending, setSending] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || disabled || sending) return
    setSending(true)
    try {
      if ((await onSend(text.trim())) !== false) setText('')
    } finally {
      setSending(false)
    }
  }
  return (
    <form className={inline ? `${styles.composer} ${styles.composerInline}` : styles.composer} onSubmit={(e) => void submit(e)}>
      {above}
      <div className={styles.composerBox} data-left={!!left}>
        {left}
        <input
          className={styles.composerInput}
          aria-label={label}
          placeholder={placeholder}
          value={text}
          maxLength={maxLength}
          disabled={disabled}
          // 対話の画面では、開いたらすぐ書けるようにする
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={autoFocus}
          enterKeyHint="send"
          onChange={(e) => setText(e.target.value)}
        />
        <button className={styles.send} aria-label={texts.home.send} disabled={disabled || sending || !text.trim()}>
          <SendIcon />
        </button>
      </div>
      {below}
    </form>
  )
}
