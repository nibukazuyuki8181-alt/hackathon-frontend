import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getIntent } from '../api/intents'
import { AgentPath } from '../components/agent/Agent'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'

const t = texts.intents

/** 探しものの登録完了。虫めがねを持って、出品とは反対向きに探しに出かける */
export function IntentListedPage() {
  const { id } = useParams()
  const [summary, setSummary] = useState('')

  useEffect(() => {
    getIntent(Number(id)).then(
      (it) => setSummary(it.conditions.summary || texts.intents.title),
      () => setSummary(texts.intents.title),
    )
  }, [id])

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '64px var(--gutter) 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32, textAlign: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <p style={{ margin: 0, fontSize: 10, letterSpacing: '0.4em', color: 'var(--color-text-sub)' }}>{t.listedTitle}</p>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontWeight: 300, fontSize: 21, lineHeight: 1.9, letterSpacing: '0.12em', whiteSpace: 'pre-line' }}>
          {summary && t.listedHeadline(summary)}
        </h1>
      </div>
      <AgentPath mode="want" label={t.listedWalking} />
      <p style={{ margin: 0, fontSize: 12, lineHeight: 2.2, letterSpacing: '0.06em', color: 'var(--color-text-sub)' }}>{t.listedBody}</p>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Link to="/" className={ui.buttonOutline}>
          {texts.listed.toHome}
        </Link>
        <Link to={`/intents/${id}`} className={ui.row} style={{ justifyContent: 'center', borderBottom: 'none', fontSize: 12 }}>
          {t.toDetail}
        </Link>
      </div>
    </div>
  )
}
