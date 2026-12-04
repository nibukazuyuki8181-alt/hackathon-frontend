import { useState } from 'react'
import { Link } from 'react-router'
import { AgentCircle } from '../components/agent/Agent'
import { CameraIcon, ScanIcon, SearchIcon, SendIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import ui from '../components/ui.module.css'
import { texts } from '../texts'
import home from './HomePage.module.css'
import styles from './TopPage.module.css'

const t = texts.top
type Role = 'sell' | 'buy'

/**
 * ログインしていなくても見られるトップ。公開しているのは説明だけ（商品の一覧はない）。
 * 入力欄と2つの入口は、ログインの画面へ進む。
 */
export function TopPage() {
  const [role, setRole] = useState<Role>('sell')
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo height={24} />
        <Link to="/login" className={styles.login}>
          {texts.login.title}
        </Link>
      </header>

      <section className={home.hero} style={{ paddingTop: 40, gap: 14 }}>
        <AgentCircle label={t.character} blink />
        <h1 className={styles.headline}>{t.headline}</h1>
        <p className={styles.lead}>{t.lead}</p>
      </section>

      <section className={home.entry}>
        <Link to="/login" className={styles.composer}>
          <span className={styles.composerText}>{t.composer}</span>
          <span className={home.composerRow} aria-hidden="true">
            <span style={{ color: 'var(--color-text-soft)', display: 'flex' }}>
              <CameraIcon />
            </span>
            <span className={home.send}>
              <SendIcon />
            </span>
          </span>
        </Link>
        <div className={home.shortcuts}>
          <Link to="/login" className={home.shortcut}>
            <SearchIcon />
            {t.want}
          </Link>
          <Link to="/login" className={home.shortcut}>
            <ScanIcon />
            {t.sell}
          </Link>
        </div>
        <p className={styles.note} style={{ textAlign: 'center', marginTop: 12 }}>
          {t.needLogin}
        </p>
      </section>

      <section className={styles.how} aria-labelledby="howto-title">
        <h2 id="howto-title" className={styles.howTitle}>
          {t.howTitle}
        </h2>
        <div role="tablist" aria-label={t.howTitle} className={styles.tabs}>
          {(['sell', 'buy'] as const).map((r) => (
            <button key={r} id={`howto-tab-${r}`} type="button" role="tab" aria-selected={role === r} aria-controls="howto-panel" className={styles.tab} onClick={() => setRole(r)}>
              {t.roles[r]}
            </button>
          ))}
        </div>
        <ol id="howto-panel" role="tabpanel" aria-labelledby={`howto-tab-${role}`} className={styles.steps}>
          {t.howTo[role].map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={styles.stepNo}>{i + 1}</span>
              <span>{s.title}</span>
            </li>
          ))}
        </ol>
        <p className={styles.note}>{t.howMore}</p>
      </section>

      <footer className={styles.footer}>
        <Link to="/help">{texts.help.title}</Link>
        <Link to="/legal/terms">{texts.legal.terms}</Link>
        <Link to="/legal/privacy">{texts.legal.privacy}</Link>
      </footer>
      <span className={ui.visuallyHidden}>{texts.tagline}</span>
    </div>
  )
}
