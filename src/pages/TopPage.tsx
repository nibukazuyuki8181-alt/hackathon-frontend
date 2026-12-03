import { Link } from 'react-router'
import { AgentPath } from '../components/agent/Agent'
import { Logo } from '../components/Logo'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './TopPage.module.css'

const t = texts.top

/** ログインしていなくても見られるトップ。説明 →「探しものを登録する」「出品する」→ しくみ */
export function TopPage() {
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

      <section className={styles.steps}>
        <h2 className={styles.stepsTitle}>{t.howTitle}</h2>
        {t.steps.map((s) => (
          <div key={s.no} className={styles.step}>
            <span className={styles.stepNo}>{s.no}</span>
            <h3 className={styles.stepTitle}>{s.title}</h3>
            <p className={styles.stepBody}>{s.body}</p>
          </div>
        ))}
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
