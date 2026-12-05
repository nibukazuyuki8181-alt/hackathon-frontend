import { Link, useNavigate, useParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { deleteIntent, getIntent, updateIntent } from '../api/intents'
import { AgentLine, AgentLoading } from '../components/agent/Agent'
import { AppHeader, ErrorState, Row, StyleChoice } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { dateOnly, yen } from '../lib/format'
import { criteriaText } from '../lib/intent'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.want

/** 探しものの詳細（本人だけが見られる）。条件を確かめ、交渉の進め方を変えたり、探すのを止めたりできる */
export function IntentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const agent = useAgent()
  const res = useResource(() => getIntent(Number(id)), [id])
  const { busy, error, run } = useAction()
  const [confirm, dialog] = useConfirm()
  const it = res.data

  if (!it)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo="/agent" />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const editable = it.status === 'active' || it.status === 'paused'
  const update = async (body: Parameters<typeof updateIntent>[1]) => {
    if (await run(async () => res.setData(await updateIntent(it.id, body)))) void agent.reload()
  }
  const remove = async () => {
    if (!(await confirm(t.deleteConfirm, { ok: t.deleteOk }))) return
    if (await run(() => deleteIntent(it.id))) {
      void agent.reload()
      navigate('/agent', { replace: true })
    }
  }

  const c = it.conditions
  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back backTo="/agent" />
      <section className={ui.section} style={{ paddingTop: 20, gap: 0 }}>
        {it.created_at && <p className={ui.fieldHint} style={{ margin: 0 }}>{t.registered(dateOnly(it.created_at))}</p>}
        <h2 style={{ margin: '6px 0 14px', fontSize: 21, lineHeight: 1.6, fontWeight: 700, whiteSpace: 'pre-wrap' }}>{it.original_text}</h2>
        <AgentLine flip>{t.status[it.status]}</AgentLine>
      </section>
      {!!it.conversation_id && <Row label={texts.messages.open} to={`/messages/${it.conversation_id}`} />}

      <section className={ui.section} style={{ gap: 0 }}>
        <dl className={ui.table} style={{ padding: '4px 16px' }}>
          <div className={ui.tableRow}>
            <dt>{t.required}</dt>
            <dd>{criteriaText(c.required)}</dd>
          </div>
          <div className={ui.tableRow}>
            <dt>{t.preferred}</dt>
            <dd>{criteriaText(c.preferred)}</dd>
          </div>
          <div className={ui.tableRow}>
            <dt>{t.desiredCondition}</dt>
            <dd>{t.orBetter(texts.conditions[c.desired_condition])}</dd>
          </div>
          <div className={ui.tableRow}>
            <dt>{t.maxPrice}</dt>
            <dd style={{ fontSize: 18, fontWeight: 700 }}>{yen(it.max_price)}</dd>
          </div>
        </dl>
        <div style={{ padding: '16px 0', borderBottom: '1px solid var(--color-line)' }}>
          <div style={{ fontSize: 14, marginBottom: 10 }}>{texts.sell.style}</div>
          <StyleChoice value={it.negotiation_style} disabled={!editable || busy} onChange={(s) => void update({ negotiation_style: s })} />
        </div>
      </section>

      <section className={ui.section} style={{ gap: 10 }}>
        {error && (
          <p className={ui.error} role="alert">
            {error}
          </p>
        )}
        {it.status === 'negotiating' && <p className={ui.note}>{t.editLocked}</p>}
        {editable && (
          <>
            <Link to={`/intents/${it.id}/edit`} className={ui.buttonOutline} style={{ minHeight: 48, fontSize: 14 }}>
              {t.edit}
            </Link>
            <button type="button" className={ui.buttonText} disabled={busy} onClick={() => void update({ paused: it.status === 'active' })}>
              {it.status === 'active' ? t.pause : t.resume}
            </button>
          </>
        )}
        {it.status !== 'fulfilled' && (
          <button type="button" className={ui.buttonText} data-tone="danger" disabled={busy} onClick={() => void remove()}>
            {t.delete}
          </button>
        )}
      </section>
      {dialog}
    </div>
  )
}
