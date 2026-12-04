import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import type { AgentTurn } from '../api/agent'
import { AgentCircle } from '../components/agent/Agent'
import { CameraIcon, ScanIcon, SearchIcon, SendIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import ui from '../components/ui.module.css'
import { turnLink } from '../lib/agentLinks'
import { yen } from '../lib/format'
import { handOffFiles } from '../lib/handoff'
import { texts } from '../texts'
import styles from './HomePage.module.css'

const t = texts.home

/**
 * ホーム。入力欄（文章を書いて送ると探しもの、写真を選ぶと出品）と、2つの入口、確認が必要なカード（あるときだけ）。
 * カードはエージェントの状況（GET /me/agent）から出す。読めなくても、入口はそのまま使える。
 */
export function HomePage() {
  const navigate = useNavigate()
  const agent = useAgent()
  const [text, setText] = useState('')
  const turns = agent.data?.your_turn ?? []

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
      <header className={styles.header}>
        <Logo height={24} />
      </header>

      <section className={styles.hero}>
        <AgentCircle label={texts.top.character} blink />
        <h1 className={styles.heading}>{t.heading}</h1>
        <p className={styles.lead}>{t.lead}</p>
      </section>

      <section className={styles.entry}>
        <form className={styles.composer} onSubmit={send}>
          <textarea
            className={styles.textarea}
            rows={2}
            aria-label={t.composerLabel}
            placeholder={t.composer}
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e)
            }}
          />
          <div className={styles.composerRow}>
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
            <button className={styles.send} aria-label={t.send} disabled={!text.trim()}>
              <SendIcon />
            </button>
          </div>
        </form>
        <div className={styles.shortcuts}>
          <Link to="/want/new" className={styles.shortcut}>
            <SearchIcon />
            {t.want}
          </Link>
          <Link to="/sell/new" className={styles.shortcut}>
            <ScanIcon />
            {t.sell}
          </Link>
        </div>
      </section>

      {turns.length > 0 && (
        <section className={styles.turns}>
          <TurnCard turn={turns[0]} />
          {turns.length > 1 && (
            <Link to="/agent" className={ui.buttonText}>
              {t.more(turns.length - 1)} ›
            </Link>
          )}
        </section>
      )}
    </div>
  )
}

function TurnCard({ turn }: { turn: AgentTurn }) {
  const title = (t.turnTitle[turn.kind] ?? t.turnTitle.request)(turn.title)
  const action = (texts.agent.turn[turn.kind] ?? texts.agent.turnOther).action
  return (
    <article className={styles.card}>
      <div className={styles.cardLabel}>{t.needConfirm}</div>
      <h2 className={styles.cardTitle}>{title}</h2>
      {turn.price != null && <div className={styles.cardPrice}>{yen(turn.price)}</div>}
      <Link to={turnLink(turn)} className={ui.buttonCard} style={{ minHeight: 50, borderRadius: 14 }}>
        {action}
      </Link>
    </article>
  )
}
