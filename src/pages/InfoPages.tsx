import { useEffect, useState, type ReactNode } from 'react'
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

/** 見出しの「1. 」「第1条（…）」から、目次に出す短い名前を作る */
const shortTitle = (h: string) => h.replace(/^\d+\.\s*/, '').replace(/^(第\d+条)（(.+)）$/, '$1 $2')
const sectionId = (i: number) => `sec-${i + 1}`

/**
 * 見出し・本文・箇条書きの文書（規約、ポリシー、出品ガイド）。
 * tabs なら、上に項目の切り替え（押すとその項目へ移動し、読んでいる項目に印が付く）。そうでなければ冒頭に開閉できる目次。
 */
function Doc({ title, lead, body, footer, tabs = false }: { title: string; lead?: string; body: readonly DocSection[]; footer?: ReactNode; tabs?: boolean }) {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    if (!tabs) return
    const els = body.map((_, i) => document.getElementById(sectionId(i))).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (top) setCurrent(els.indexOf(top.target as HTMLElement))
      },
      { rootMargin: '-120px 0px -60% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [tabs, body])

  // 切り替えの中で、読んでいる項目が見えるように横にだけ送る（ページは動かさない）
  useEffect(() => {
    const tab = tabs ? document.getElementById(`tab-${current}`) : null
    const nav = tab?.parentElement
    if (tab && nav) nav.scrollTo({ left: tab.offsetLeft - nav.clientWidth / 2 + tab.clientWidth / 2, behavior: 'smooth' })
  }, [tabs, current])

  const jump = (i: number) => {
    setCurrent(i)
    document.getElementById(sectionId(i))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <AppHeader title={title} back />
      {tabs && (
        <nav className={styles.tabs} aria-label={texts.common.toc}>
          {body.map((s, i) => (
            <button
              key={s.h}
              id={`tab-${i}`}
              type="button"
              className={styles.tab}
              aria-current={i === current ? 'true' : undefined}
              onClick={() => jump(i)}
            >
              {shortTitle(s.h)}
            </button>
          ))}
        </nav>
      )}
      <article className={styles.doc}>
        {lead && <p className={styles.docLead}>{lead}</p>}
        {!tabs && (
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
        )}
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
  return <Doc title={texts.guide.title} lead={texts.guide.lead} body={texts.guide.body} tabs />
}
