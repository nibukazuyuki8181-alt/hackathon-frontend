import { useState } from 'react'
import { Link } from 'react-router'
import { AgentPath } from '../components/agent/Agent'
import { HowDiagram, StepIcon } from '../components/HowTo'
import { Logo } from '../components/Logo'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './TopPage.module.css'

const t = texts.top

type Role = 'sell' | 'buy'
const ICONS: Record<Role, string[]> = {
  sell: ['camera', 'yen', 'walk', 'check', 'box'],
  buy: ['pen', 'yen', 'search', 'check', 'box'],
}

/** ログインしていなくても見られるトップ。説明 →「探しものを登録する」「出品する」→ 使い方（売りたい人・買いたい人） */
export function TopPage() {
  const [role, setRole] = useState<Role>('sell')
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo height={18} />
        <Link to="/login" className={styles.login}>
          {texts.login.title}
        </Link>
      </header>

      <section className={styles.hero}>
        <h1 className={styles.headline}>{t.headline}</h1>
        <AgentPath mode="loop" label={t.walking} />
        <p className={styles.lead}>{t.lead}</p>
        <div className={styles.actions}>
          <Link to="/login?mode=signup" className={ui.button}>
            {t.addIntent}
          </Link>
          <Link to="/login?mode=signup" className={ui.buttonOutline}>
            {t.addItem}
          </Link>
        </div>
      </section>

      <section className={styles.steps} aria-labelledby="howto-title">
        <h2 id="howto-title" className={styles.stepsTitle}>
          {t.howTitle}
        </h2>
        <p className={styles.howLead}>{t.howLead}</p>
        <HowDiagram />
        <div role="tablist" aria-label={t.howTitle} className={styles.roleTabs}>
          {(['sell', 'buy'] as const).map((r) => (
            <button
              key={r}
              id={`howto-tab-${r}`}
              type="button"
              role="tab"
              aria-selected={role === r}
              aria-controls="howto-panel"
              className={styles.roleTab}
              onClick={() => setRole(r)}
            >
              {t.roles[r]}
            </button>
          ))}
        </div>
        <ol id="howto-panel" role="tabpanel" aria-labelledby={`howto-tab-${role}`} className={styles.stepList}>
          {t.howTo[role].map((s, i) => (
            <li key={s.no} className={styles.step}>
              <span className={styles.stepIcon}>
                <StepIcon name={ICONS[role][i]} />
              </span>
              <div className={styles.stepText}>
                <span className={styles.stepNo}>{s.no}</span>
                <h3 className={styles.stepTitle}>{s.title}</h3>
                <p className={styles.stepBody}>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link to="/login?mode=signup" className={ui.button}>
          {role === 'sell' ? t.addItem : t.addIntent}
        </Link>
      </section>

      <footer className={styles.footer}>
        <Link to="/guide/sell">{texts.guide.title}</Link>
        <Link to="/help">{texts.help.title}</Link>
        <Link to="/legal/terms">{texts.legal.terms}</Link>
        <Link to="/legal/privacy">{texts.legal.privacy}</Link>
      </footer>
    </div>
  )
}
