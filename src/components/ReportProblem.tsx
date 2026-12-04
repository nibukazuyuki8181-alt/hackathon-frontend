import { useRef, useState, type FormEvent } from 'react'
import { sendReport, type ReportReasonCode, type ReportTarget } from '../api/trade'
import { useAction } from '../lib/useResource'
import { texts } from '../texts'
import ui from './ui.module.css'

const t = texts.report
const REASONS = Object.keys(t.reasons) as ReportReasonCode[]

/**
 * 「問題を報告する」。理由と任意のひとことを運営に送る（記録として残る。相手には伝わらない）。
 * 「この相手とは今後取引しない」を選ぶと、エージェントがその相手を交渉の相手にしなくなる。
 */
export function ReportProblem({ targetType, targetId }: { targetType: ReportTarget; targetId: number }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState<ReportReasonCode | null>(null)
  const [note, setNote] = useState('')
  const [block, setBlock] = useState(false)
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()

  const open = () => {
    setDone(false)
    ref.current?.showModal()
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!reason) return
    const ok = await run(() => sendReport({ target_type: targetType, target_id: targetId, reason_code: reason, note: note.trim(), block }))
    if (ok) {
      setDone(true)
      setReason(null)
      setNote('')
      setBlock(false)
    }
  }

  return (
    <>
      <button type="button" className={ui.buttonText} onClick={open}>
        {t.open}
      </button>
      <dialog ref={ref} className={ui.dialog} aria-label={t.open}>
        {done ? (
          <>
            <p className={ui.dialogText} role="status">
              {t.done}
            </p>
            <button type="button" className={ui.button} onClick={() => ref.current?.close()}>
              {t.close}
            </button>
          </>
        ) : (
          <form onSubmit={(e) => void submit(e)} className={ui.fieldGroup}>
            <p className={ui.dialogText} style={{ margin: 0, fontWeight: 700 }}>
              {t.open}
            </p>
            <p className={ui.note}>{t.lead}</p>
            <div role="radiogroup" aria-label={t.reason}>
              {REASONS.map((r) => (
                <label key={r} className={ui.radioRow}>
                  <input type="radio" name="report-reason" checked={reason === r} onChange={() => setReason(r)} />
                  <span>{t.reasons[r]}</span>
                </label>
              ))}
            </div>
            <label className={ui.field}>
              <span>
                {t.note}
                {texts.common.gap}
                <span className={ui.fieldHint}>{texts.trade.optional}</span>
              </span>
              <textarea className={ui.textarea} style={{ minHeight: 80 }} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            </label>
            <label className={ui.checkRow}>
              <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} />
              <span>
                {t.block}
                <small>{t.blockNote}</small>
              </span>
            </label>
            {error && (
              <p className={ui.error} role="alert">
                {error}
              </p>
            )}
            <div className={ui.dialogActions}>
              <button type="button" className={ui.buttonOutline} onClick={() => ref.current?.close()}>
                {texts.common.cancel}
              </button>
              <button className={ui.button} disabled={busy || !reason}>
                {t.submit}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  )
}
