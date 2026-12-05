import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../api/client'
import { askHelp } from '../api/help'
import { AgentSay, ChatLog, Composer, SayActions, Thinking, UserSay } from '../components/Chat'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { QUESTION_MAX, recentHistory, type HelpMessage } from '../lib/helpChat'
import { texts } from '../texts'
import styles from './AskPage.module.css'

const t = texts.ask

/**
 * 使い方を AI に聞く対話。やりとりは画面の中だけに持つ（保存しない。画面を離れると消える）。
 * 質問を送る → 調べています… → 答え（あればアプリの中のページへのリンク）。
 */
export function AskPage() {
  const [messages, setMessages] = useState<HelpMessage[]>([])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  // 失敗した質問を入力欄に戻す（入力欄を作り直して、初めの文として入れる）
  const [draft, setDraft] = useState({ text: '', n: 0 })

  const ask = async (question: string) => {
    const history = recentHistory(messages)
    setMessages((m) => [...m, { role: 'user', text: question }])
    setPending(true)
    setError('')
    try {
      const r = await askHelp(question, history)
      setMessages((m) => [...m, { role: 'assistant', text: r.answer, links: r.links }])
    } catch (e) {
      // 送れなかった質問は吹き出しから外し、入力欄に戻す
      setMessages((m) => m.slice(0, -1))
      setDraft((d) => ({ text: question, n: d.n + 1 }))
      setError(errorMessage(e))
    } finally {
      setPending(false)
    }
  }
  // 入力欄はすぐ空にして、答えを待つ。答えを待っている間は送らない（書いた文は入力欄に残す）
  const send = (question: string) => {
    if (pending) return false
    void ask(question)
  }

  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back backTo="/guide" />
      <ChatLog watch={`${messages.length}/${pending}/${error}`}>
        <AgentSay>
          <p>{t.intro}</p>
          <SayActions>
            {t.examples.map((q) => (
              <button key={q} type="button" className={ui.buttonOutline} disabled={pending} onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </SayActions>
        </AgentSay>

        <div className={styles.talk} aria-live="polite">
          {messages.map((m, i) =>
            m.role === 'user' ? (
              <UserSay key={i}>{m.text}</UserSay>
            ) : (
              <AgentSay key={i}>
                <p className={styles.answer}>{m.text}</p>
                {m.links && m.links.length > 0 && (
                  <SayActions>
                    {m.links.map((l) => (
                      <Link key={l.path} to={l.path} className={ui.buttonOutline}>
                        {l.label}
                      </Link>
                    ))}
                  </SayActions>
                )}
              </AgentSay>
            ),
          )}
          {pending && (
            <AgentSay>
              <Thinking>{t.thinking}</Thinking>
            </AgentSay>
          )}
        </div>

        {error && (
          <AgentSay>
            <p role="alert">{error}</p>
          </AgentSay>
        )}
      </ChatLog>

      <Composer
        key={draft.n}
        initialText={draft.text}
        placeholder={t.composer}
        label={t.composerLabel}
        maxLength={QUESTION_MAX}
        onSend={send}
        autoFocus={draft.n > 0}
      />
    </div>
  )
}
