import { useCallback, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { AgentCircle } from '../components/agent/Agent'
import { Thinking } from '../components/Chat'
import { CameraIcon, ChecklistIcon, HelpIcon, MicIcon, ScanIcon, SearchIcon, SendIcon, StopIcon } from '../components/icons'
import { TopBar } from '../components/TopIcons'
import ui from '../components/ui.module.css'
import { todoCount } from '../lib/agentCards'
import { handOffFiles } from '../lib/handoff'
import { useVoiceInput } from '../lib/useVoiceInput'
import { appendTranscript, formatElapsed } from '../lib/voice'
import { texts } from '../texts'
import styles from './HomePage.module.css'

const t = texts.home
const MAX_LENGTH = 1000

/**
 * ホーム。対話の入口だけ: 入力欄（文章を書いて送ると探しもの、写真を選ぶと出品）と、4つの入口（探しもの・出品・アプリの使い方・やることの確認）。
 * やることの件数は、右上の「やることリスト」と同じ数（GET /me/agent の your_turn）。
 */
export function HomePage() {
  const navigate = useNavigate()
  const todos = todoCount(useAgent().data)
  const [text, setText] = useState('')
  const textarea = useRef<HTMLTextAreaElement>(null)

  // 聞き取った文は入力欄に入れるだけで、送らない（直してから送れるように）
  const voice = useVoiceInput(
    useCallback((heard: string) => {
      setText((current) => appendTranscript(current, heard, MAX_LENGTH))
      // 入力欄に戻り、文の終わりにカーソルを置く
      requestAnimationFrame(() => {
        const el = textarea.current
        if (!el) return
        el.focus()
        el.setSelectionRange(el.value.length, el.value.length)
        el.scrollTop = el.scrollHeight
      })
    }, []),
  )
  const recording = voice.state === 'recording'
  const busy = voice.state !== 'idle'

  const send = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    navigate('/want/new', { state: { text: text.trim() } })
  }
  const pick = (files: File[]) => {
    if (files.length === 0) return
    handOffFiles(files)
    navigate('/sell/new')
  }

  return (
    <div className={ui.page}>
      <TopBar />

      <section className={styles.hero}>
        <AgentCircle label={texts.top.character} blink />
        <h1 className={styles.heading}>{t.heading}</h1>
        <p className={styles.lead}>{t.lead}</p>
      </section>

      <section className={styles.entry}>
        <form className={styles.composer} onSubmit={send}>
          <textarea
            ref={textarea}
            className={styles.textarea}
            rows={2}
            aria-label={t.composerLabel}
            placeholder={t.composer}
            value={text}
            maxLength={MAX_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e)
            }}
          />
          <div className={styles.composerRow}>
            <div className={styles.tools}>
              {!busy && (
                <label className={styles.photo}>
                  <CameraIcon />
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    aria-label={t.photo}
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? [])
                      e.target.value = ''
                      pick(files)
                    }}
                  />
                </label>
              )}
              {voice.supported && (
                <button
                  type="button"
                  className={recording ? `${styles.mic} ${styles.micOn}` : styles.mic}
                  aria-label={recording ? t.voice.stop : t.voice.start}
                  title={recording ? t.voice.stop : t.voice.start}
                  aria-pressed={recording}
                  disabled={busy && !recording}
                  onClick={recording ? voice.stop : voice.start}
                >
                  {recording ? <StopIcon /> : <MicIcon />}
                </button>
              )}
              {voice.state === 'starting' && <Thinking>{t.voice.starting}</Thinking>}
              {recording && (
                <>
                  <span className={styles.voiceStatus}>
                    <span role="status">{t.voice.speak}</span>
                    <span className={styles.voiceTime} role="timer" aria-live="off">
                      {formatElapsed(voice.seconds)}
                    </span>
                  </span>
                  <button type="button" className={styles.voiceCancel} onClick={voice.cancel}>
                    {t.voice.cancel}
                  </button>
                </>
              )}
              {voice.state === 'transcribing' && <Thinking>{t.voice.transcribing}</Thinking>}
            </div>
            <button className={styles.send} aria-label={t.send} disabled={!text.trim()}>
              <SendIcon />
            </button>
          </div>
        </form>
        {!text.trim() && !busy && (
          <div className={styles.examples} role="group" aria-label={t.examplesLabel}>
            <span className={styles.examplesLabel} aria-hidden="true">
              {t.examplesLabel}
            </span>
            {t.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                className={styles.example}
                onClick={() => {
                  // 入力欄に入れるだけ。送るのは本人が送るボタンを押したとき
                  setText(ex)
                  requestAnimationFrame(() => textarea.current?.focus())
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        )}
        {voice.error && (
          <p className={`${ui.error} ${styles.voiceError}`} role="alert">
            {voice.error}
          </p>
        )}
        <div className={styles.shortcuts}>
          <Link to="/want/new" className={styles.shortcut}>
            <SearchIcon />
            {t.want}
          </Link>
          <Link to="/sell/new" className={styles.shortcut}>
            <ScanIcon />
            {t.sell}
          </Link>
          <Link to="/guide" className={`${styles.shortcut} ${styles.shortcutWide}`}>
            <HelpIcon />
            {t.ask}
          </Link>
          <Link to="/todos" className={`${styles.shortcut} ${styles.shortcutWide}`} aria-label={todos > 0 ? t.todosCount(todos) : undefined}>
            <span className={styles.shortcutIcon}>
              <ChecklistIcon size={17} />
              {todos > 0 && <span className={styles.badge}>{todos}</span>}
            </span>
            {t.todos}
          </Link>
        </div>
      </section>

    </div>
  )
}
