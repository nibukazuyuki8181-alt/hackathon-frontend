import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { deleteIntent, getIntent, updateIntent, type OwnIntent } from '../api/intents'
import { AgentLoading, AgentStatus } from '../components/agent/Agent'
import { AppHeader, Empty, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { criterionText } from '../lib/intent'
import { texts } from '../texts/ja'

const t = texts.intents

/** 探しものの詳細（本人だけが見られる） */
export function IntentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [it, setIt] = useState<OwnIntent | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getIntent(Number(id)).then(setIt, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [id])

  if (error)
    return (
      <>
        <AppHeader title={t.title} back />
        <Empty>{error}</Empty>
      </>
    )
  if (!it)
    return (
      <>
        <AppHeader title={t.title} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )

  const togglePause = async () => {
    setBusy(true)
    setMessage('')
    try {
      setIt(await updateIntent(it.id, { paused: it.status === 'active' }))
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(t.deleteConfirm)) return
    setBusy(true)
    try {
      await deleteIntent(it.id)
      navigate('/intents', { replace: true })
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : texts.errors.unknown)
      setBusy(false)
    }
  }

  const c = it.conditions
  return (
    <>
      <AppHeader title={t.title} back />
      <div style={{ padding: '32px var(--gutter) 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <AgentStatus
          state={it.status === 'active' ? 'searching' : it.status === 'negotiating' ? 'negotiating' : it.status === 'fulfilled' ? 'sold' : 'paused'}
          label={t.status[it.status]}
        />
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, letterSpacing: '0.12em' }}>{t.status[it.status]}</span>
        {it.negotiation_id && (
          <Link to={`/negotiations/${it.negotiation_id}`} className={ui.row} style={{ justifyContent: 'center', borderBottom: 'none', fontSize: 12 }}>
            {texts.negotiation.open}
          </Link>
        )}
      </div>
      <SectionBand>{t.conditions}</SectionBand>
      {c.summary && <Row label={<span style={{ fontFamily: 'var(--font-serif)' }}>{c.summary}</span>} />}
      {c.required.map((x) => (
        <Row key={`r${x.key}${x.label ?? ''}${x.op}`} label={criterionText(x)} value={t.required} />
      ))}
      {c.preferred.map((x) => (
        <Row key={`p${x.key}${x.label ?? ''}${x.op}`} label={criterionText(x)} value={t.preferred} />
      ))}
      <Row label={t.desiredCondition} value={texts.conditions[c.desired_condition]} />
      <Row label={t.maxPrice} value={<span style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-text)' }}>{yen(it.max_price)}</span>} />
      <Row label={texts.sell.style} value={texts.styles[it.negotiation_style].label} />
      <SectionBand>{t.original}</SectionBand>
      <p className={ui.note} style={{ padding: '0 var(--gutter)' }}>
        {it.original_text}
      </p>
      {message && (
        <p className={ui.error} style={{ padding: '16px var(--gutter) 0' }} role="status">
          {message}
        </p>
      )}
      {(it.status === 'active' || it.status === 'paused') && (
        <div style={{ padding: '32px var(--gutter) 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link to={`/intents/${it.id}/edit`} className={ui.button}>
            {t.edit}
          </Link>
          <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => void togglePause()}>
            {it.status === 'active' ? t.pause : t.resume}
          </button>
        </div>
      )}
      {it.status === 'negotiating' && (
        <p className={ui.note} style={{ padding: '24px var(--gutter) 0' }}>
          {t.editLocked}
        </p>
      )}
      {it.status !== 'fulfilled' && (
        <button
          type="button"
          className={ui.row}
          style={{ justifyContent: 'center', color: 'var(--color-danger)', borderBottom: 'none', marginTop: 16 }}
          disabled={busy}
          onClick={() => void remove()}
        >
          {t.delete}
        </button>
      )}
    </>
  )
}
