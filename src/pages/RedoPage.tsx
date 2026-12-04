import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getNegotiation, redoNegotiation } from '../api/negotiations'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, BottomAction, ErrorState } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { formatPriceInput, parsePrice } from '../lib/price'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.redo

/** 交渉し直す（購入者だけ・1回まで）。希望金額と伝えたいことを、自分の側の交渉にだけ伝える */
export function RedoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const res = useResource(() => getNegotiation(Number(id)), [id])
  const [price, setPrice] = useState('')
  const [note, setNote] = useState('')
  const { busy, error, run } = useAction()
  const n = res.data
  const back = `/negotiations/${id}`

  if (!n)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo={back} />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )
  if (n.status !== 'agreed' || n.role !== 'buyer' || !n.redo_available)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo={back} />
        <p className={ui.empty}>{t.unavailable}</p>
      </div>
    )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await run(() => redoNegotiation(n.id, { target_price: parsePrice(price) ?? undefined, note: note.trim() }))
    if (ok) navigate(back, { replace: true })
  }

  return (
    <form className={ui.page} onSubmit={(e) => void submit(e)} noValidate>
      <AppHeader title={t.title} back backTo={back} />
      <section className={ui.section} style={{ paddingTop: 24, gap: 22 }}>
        <div className={ui.tableRow} style={{ padding: '0 0 16px' }}>
          <span className={ui.tableKey} style={{ fontSize: 14 }}>
            {t.current}
          </span>
          <span style={{ fontSize: 26, fontWeight: 700 }}>{n.agreed_price !== null && yen(n.agreed_price)}</span>
        </div>
        <label className={ui.field} style={{ fontSize: 14, color: 'var(--color-text)' }}>
          {t.target}
          <span className={ui.fieldHint}>{t.targetHint}</span>
          <span className={ui.priceBox}>
            ¥
            <input inputMode="numeric" value={price} onChange={(e) => setPrice(formatPriceInput(e.target.value))} />
          </span>
        </label>
        <label className={ui.field} style={{ fontSize: 14, color: 'var(--color-text)' }}>
          {t.note}
          <span className={ui.fieldHint}>{t.noteHint}</span>
          <textarea className={ui.textarea} rows={4} value={note} maxLength={200} placeholder={t.notePlaceholder} onChange={(e) => setNote(e.target.value)} />
        </label>
        <p className={ui.note} style={{ fontSize: 12 }}>
          {t.rule}
        </p>
      </section>
      <BottomAction>
        {error && (
          <p className={ui.error} role="alert">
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
