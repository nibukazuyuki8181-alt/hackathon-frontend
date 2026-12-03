import type { ReactNode } from 'react'
import { AppHeader, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './InfoPages.module.css'

/** ログインしていなくても開ける画面の外枠（ログイン後は AppShell の中に出す） */
export function PublicFrame({ children }: { children: ReactNode }) {
  return <div className={styles.frame}>{children}</div>
}

/** ヘルプセンター: よくある質問 */
export function HelpPage() {
  const t = texts.help
  return (
    <>
      <AppHeader title={t.title} back />
      <SectionBand>{t.faq}</SectionBand>
      {t.items.map((it) => (
        <details key={it.q} className={styles.qa}>
          <summary className={styles.q}>{it.q}</summary>
          <p className={styles.a}>{it.a}</p>
        </details>
      ))}
      <SectionBand>{t.contact}</SectionBand>
      <p className={ui.note} style={{ padding: '16px var(--gutter) 32px' }}>
        {t.contactBody}
      </p>
    </>
  )
}

/** 規約・ポリシーの一覧 */
export function LegalPage({ base }: { base: string }) {
  const t = texts.legal
  return (
    <>
      <AppHeader title={t.title} back />
      <Row label={t.terms} to={`${base}/terms`} />
      <Row label={t.privacy} to={`${base}/privacy`} />
    </>
  )
}

function Doc({ title, body }: { title: string; body: readonly { h: string; p: string }[] }) {
  return (
    <>
      <AppHeader title={title} back />
      <article className={styles.doc}>
        {body.map((s) => (
          <section key={s.h}>
            <h2 className={styles.docH}>{s.h}</h2>
            <p className={styles.docP}>{s.p}</p>
          </section>
        ))}
        <p className={styles.enacted}>{texts.legal.enacted}</p>
      </article>
    </>
  )
}

export function TermsPage() {
  return <Doc title={texts.legal.terms} body={texts.legal.termsBody} />
}

export function PrivacyPage() {
  return <Doc title={texts.legal.privacy} body={texts.legal.privacyBody} />
}
