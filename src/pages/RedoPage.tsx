import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { getNegotiation, redoNegotiation, type Negotiation } from '../api/negotiations'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, BottomAction, Empty, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { texts } from '../texts/ja'

const t = texts.redo

/** 交渉し直す。希望金額と伝えたいことを、自分の側の交渉係にだけ伝える（各側1回） */
export function RedoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [n, setN] = useState<Negotiation | null>(null)
  const [price, setPrice] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getNegotiation(Number(id)).then(setN, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [id])

  if (!n)
    return (
      <>
        <AppHeader title={t.title} back />
        {error ? <Empty>{error}</Empty> : <AgentLoading label={texts.common.loading} />}
      </>
    )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const text = price.replace(/[,，\s]/g, '')
    const target = text === '' ? undefined : Number(text)
    setBusy(true)
    try {
      await redoNegotiation(n.id, { target_price: target, note: note.trim() })
      navigate(`/negotiations/${n.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : texts.errors.unknown)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <AppHeader title={t.title} back />
      <div style={{ padding: '32px var(--gutter) 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 10, letterSpacing: '0.24em', color: 'var(--color-text-sub)' }}>{t.current}</span>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: 26 }}>{n.agreed_price !== null && yen(n.agreed_price)}</span>
      </div>
      <p className={ui.note} style={{ padding: '16px var(--gutter) 0' }}>
        {t.lead}
      </p>
      <SectionBand>{t.title}</SectionBand>
      <div className={ui.section}>
        <label className={ui.field}>
          {t.target}
          <span className={ui.priceBox}>
            ¥
            <input className={ui.input} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d,]/g, ''))} />
          </span>
          <span className={ui.fieldHint}>{t.targetHint(n.role)}</span>
        </label>
        <label className={ui.field}>
          {t.note}
          <textarea className={ui.textarea} value={note} maxLength={200} placeholder={t.notePlaceholder} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      <BottomAction>
        {error && (
          <p className={ui.error} style={{ marginBottom: 8 }}>
            {error}
          </p>
        )}
        <button className={ui.button} disabled={busy || (!price.trim() && !note.trim())}>
          {busy ? t.submitting : t.submit}
        </button>
      </BottomAction>
    </form>
  )
}
