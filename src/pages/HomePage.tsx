import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AgentCircle } from '../components/agent/Agent'
import { CameraIcon, ScanIcon, SearchIcon, SendIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import { TopBar } from '../components/TopIcons'
import ui from '../components/ui.module.css'
import { handOffFiles } from '../lib/handoff'
import { texts } from '../texts'
import styles from './HomePage.module.css'

const t = texts.home

/**
 * ホーム。対話の入口だけ: 入力欄（文章を書いて送ると探しもの、写真を選ぶと出品）と、2つの入口。
 * 確認することは、右上の「やることリスト」とエージェントタブで見る。
 */
export function HomePage() {
  const navigate = useNavigate()
  const [text, setText] = useState('')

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
      <TopBar>
        <span className={styles.logo}>
          <Logo height={24} />
        </span>
      </TopBar>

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

    </div>
  )
}
