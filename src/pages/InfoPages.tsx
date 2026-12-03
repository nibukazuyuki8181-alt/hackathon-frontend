import type { ReactNode } from 'react'
import { AppHeader, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts'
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

type DocSection = {
  readonly h: string
  readonly p?: string
  readonly list?: readonly string[]
}

/** 見出しの「1. 」「第1条（…）」から、目次に出す短い名前を作る */
const shortTitle = (h: string) => h.replace(/^\d+\.\s*/, '').replace(/^(第\d+条)（(.+)）$/, '$1 $2')
const sectionId = (i: number) => `sec-${i + 1}`

/**
 * 見出し・本文・箇条書きの文書（規約、ポリシー）。冒頭に開閉できる目次を置く。
 */
function Doc({ title, lead, body, footer }: { title: string; lead?: string; body: readonly DocSection[]; footer?: ReactNode }) {
  const jump = (i: number) => document.getElementById(sectionId(i))?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      <AppHeader title={title} back />
      <article className={styles.doc}>
        {lead && <p className={styles.docLead}>{lead}</p>}
        <details className={styles.toc}>
          <summary>{texts.common.toc}</summary>
          <ol>
            {body.map((s, i) => (
              <li key={s.h}>
                <a
                  href={`#${sectionId(i)}`}
                  onClick={(e) => {
                    e.preventDefault()
                    jump(i)
                  }}
                >
                  {s.h}
                </a>
              </li>
            ))}
          </ol>
        </details>
        {body.map((s, i) => (
          <section key={s.h} id={sectionId(i)} className={styles.docSection}>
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
    <Doc title={texts.legal.terms} lead={texts.legal.termsLead} body={texts.legal.termsBody} footer={<p className={styles.enacted}>{texts.legal.enacted}</p>} />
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

/**
 * 出品ガイド。はじめは大きな項目だけを並べ、押した項目の中身をその下に開く（いくつでも同時に開ける）。
 */
export function SellGuidePage() {
  const g = texts.guide
  const body: readonly DocSection[] = g.body
  return (
    <>
      <AppHeader title={g.title} back />
      <article className={styles.doc}>
        <p className={styles.docLead}>{g.lead}</p>
        <div className={styles.acc}>
          {body.map((s, i) => (
            <details key={s.h} id={sectionId(i)} className={styles.accItem}>
              <summary className={styles.accHead}>
                <span className={styles.accNo}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.accTitle}>{shortTitle(s.h)}</span>
                <svg className={styles.accMark} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              </summary>
              <div className={styles.accBody}>
                {s.p && <p className={styles.docP}>{s.p}</p>}
                {s.list && (
                  <ol className={styles.docList}>
                    {s.list.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ol>
                )}
              </div>
            </details>
          ))}
        </div>
      </article>
    </>
  )
}
