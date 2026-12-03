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
      <Row label={texts.guide.title} to="/guide/sell" />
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

type DocSection = { readonly h: string; readonly p?: string; readonly list?: readonly string[] }

/** 見出し・本文・箇条書きの文書（規約、ポリシー、出品ガイド） */
function Doc({ title, lead, body, footer }: { title: string; lead?: string; body: readonly DocSection[]; footer?: ReactNode }) {
  return (
    <>
      <AppHeader title={title} back />
      <article className={styles.doc}>
        {lead && <p className={styles.docLead}>{lead}</p>}
        {body.map((s) => (
          <section key={s.h}>
            <h2 className={styles.docH}>{s.h}</h2>
            {s.p && <p className={styles.docP}>{s.p}</p>}
            {s.list && (
              <ol className={styles.docList}>
                {s.list.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            )}
          </section>
        ))}
        {footer}
      </article>
    </>
  )
}

export function TermsPage() {
  return (
    <Doc
      title={texts.legal.terms}
      lead={texts.legal.termsLead}
      body={texts.legal.termsBody}
      footer={<p className={styles.enacted}>{texts.legal.enacted}</p>}
    />
  )
}

export function PrivacyPage() {
  return (
    <Doc
      title={texts.legal.privacy}
      lead={texts.legal.privacyLead}
      body={texts.legal.privacyBody}
      footer={<p className={styles.enacted}>{texts.legal.enacted}</p>}
    />
  )
}

/** 出品ガイド */
export function SellGuidePage() {
  return <Doc title={texts.guide.title} lead={texts.guide.lead} body={texts.guide.body} />
}
