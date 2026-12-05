import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { getRestrictions } from '../api/items'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, ErrorState, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { useResource } from '../lib/useResource'
import { lang, texts } from '../texts'
import styles from './InfoPages.module.css'

/** ログインしていなくても開ける画面の外枠（ログイン後は AppShell の中に出す） */
export function PublicFrame({ children }: { children: ReactNode }) {
  return <div className={styles.frame}>{children}</div>
}

/** ヘルプセンター: よくある質問と、くわしい説明への入口 */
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
      <SectionBand>{t.more}</SectionBand>
      <Row label={texts.guide.title} to="/guide" />
      <Row label={t.restrictions} to="/help/restrictions" />
      <Row label={t.safety} to="/help/safety" />
      <SectionBand>{t.contact}</SectionBand>
      <p className={ui.note} style={{ padding: '8px var(--gutter) 32px' }}>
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

/** 大きな項目だけを並べ、押した項目の中身をその下に開く（いくつでも同時に開ける） */
function Accordion({ title, lead, body, footer }: { title: string; lead: string; body: readonly DocSection[]; footer?: ReactNode }) {
  return (
    <>
      <AppHeader title={title} back />
      <article className={styles.doc}>
        <p className={styles.docLead}>{lead}</p>
        <div className={styles.acc}>
          {body.map((s, i) => (
            <details key={s.h} id={sectionId(i)} className={styles.accItem}>
              <summary className={styles.accHead}>
                <span className={styles.accNo}>{i + 1}</span>
                <span className={styles.accTitle}>{shortTitle(s.h)}</span>
                <svg className={styles.accMark} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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
        {footer}
      </article>
    </>
  )
}

/** 使い方（売るとき・買うときの流れと、こつ） */
export function HowToPage() {
  const g = texts.guide
  const auth = useAuth()
  // ログインしているときだけ、AI に質問する入口を出す（質問の画面はログイン後だけ）
  const footer = auth.status === 'ready' ? (
    <Link to="/ask" className={ui.buttonCard} style={{ marginTop: 20, textDecoration: 'none' }}>
      {texts.ask.fromGuide}
    </Link>
  ) : undefined
  return <Accordion title={g.title} lead={g.lead} body={g.body} footer={footer} />
}

/** 取引の安全（代金の預かり・発送の期限・自動完了・取り消し・メッセージ・報告） */
export function SafetyPage() {
  const g = texts.safety
  return <Accordion title={g.title} lead={g.lead} body={g.body} />
}

/** 出品できないもの・確かめてから出品するものの一覧（GET /restrictions。ログインなしで読める） */
export function RestrictionsPage() {
  const t = texts.restrictions
  const res = useResource(() => getRestrictions(lang), [])
  const group = (level: 'block' | 'confirm') => (res.data ?? []).filter((r) => r.level === level)
  const examples = (e: string | string[]) => (Array.isArray(e) ? e.join(texts.common.listSep) : e)
  const section = (level: 'block' | 'confirm', title: string, lead: string) => {
    const rules = group(level)
    if (rules.length === 0) return null
    return (
      <>
        <SectionBand>{title}</SectionBand>
        <p className={ui.note} style={{ padding: '0 var(--gutter) 8px' }}>
          {lead}
        </p>
        <dl className={styles.rules}>
          {rules.map((r) => (
            <div key={r.code} className={styles.rule}>
              <dt>{r.label}</dt>
              <dd>
                {(level === 'block' ? r.reason : r.ask) || r.reason || r.ask}
                {r.examples && r.examples.length > 0 && (
                  <small>
                    {t.examples}
                    {texts.common.colon}
                    {examples(r.examples)}
                  </small>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </>
    )
  }
  return (
    <>
      <AppHeader title={t.title} back backTo="/help" />
      <p className={ui.note} style={{ padding: '20px var(--gutter) 0' }}>
        {t.lead}
      </p>
      {res.loading && <AgentLoading label={texts.common.loading} />}
      {res.error && <ErrorState message={res.error} onRetry={() => void res.reload()} />}
      {res.data && res.data.length === 0 && <p className={ui.empty}>{t.empty}</p>}
      {section('block', t.block, t.blockLead)}
      {section('confirm', t.confirm, t.confirmLead)}
      <div style={{ height: 32 }} />
    </>
  )
}
