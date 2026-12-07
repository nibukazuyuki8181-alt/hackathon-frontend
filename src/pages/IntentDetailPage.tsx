import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { deleteIntent, getIntent, updateIntent } from '../api/intents'
import { AgentLoading } from '../components/agent/Agent'
import { CandidateList } from '../components/CandidateList'
import { IntentProgressPanel } from '../components/IntentProgress'
import { AppHeader, ErrorState, InlineNotice, Row, StyleChoice } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { dateOnly, yen } from '../lib/format'
import { criteriaText } from '../lib/intent'
import { intentProgress } from '../lib/intentProgress'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.want

/**
 * 探しものの詳細（本人だけが見られる）。
 * 上に、進み具合（5段のバーと、いまの状況のカード。intentProgress で決める）。その下に、並んでいる候補（金額がまとまった商品は、写真・商品名・金額・期限。押すと購入の確認。相談中は件数だけ）。
 * その下で条件を確かめ、交渉の進め方を変えたり、探すのを止めたりできる（候補が並んでいても変えられる。条件を変える・止めると、候補は取り消される）。
 */
export function IntentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const agent = useAgent()
  // 候補は裏で増えたり減ったりするので、開いている間は読み直す（操作の途中は止める）
  const [polling, setPolling] = useState(true)
  const res = useResource(() => getIntent(Number(id)), [id], { pollMs: 8000, active: polling })
  const { busy, error, run } = useAction()
  const [confirm, dialog] = useConfirm()
  const it = res.data

  if (!it)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo="/wants" />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  // 見つかった（買った）探しもの以外は、候補が並んでいても変えられる
  const editable = it.status !== 'fulfilled'
  const candidates = it.candidates ?? []
  const matched = candidates.filter((x) => x.status === 'matched').length
  const progress = intentProgress(it)

  /** 読み直しと重ならないように、操作の間は読み直しを止める */
  const act = async (fn: () => Promise<unknown>) => {
    setPolling(false)
    try {
      return await run(fn)
    } finally {
      setPolling(true)
    }
  }
  const update = async (body: Parameters<typeof updateIntent>[1]) => {
    if (await act(async () => res.setData(await updateIntent(it.id, body)))) void agent.reload()
  }
  const pause = async () => {
    // 止めると、並んでいる候補と進行中の相談は取り消される
    if (candidates.length > 0 && !(await confirm(t.pauseConfirm, { ok: t.pauseOk }))) return
    await update({ paused: true })
  }
  const remove = async () => {
    if (!(await confirm(t.deleteConfirm, { ok: t.deleteOk }))) return
    if (await act(() => deleteIntent(it.id))) {
      void agent.reload()
      navigate('/wants', { replace: true })
    }
  }

  const c = it.conditions
  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back backTo="/wants" />
      <section className={ui.section} style={{ paddingTop: 20, gap: 0 }}>
        {it.created_at && <p className={ui.fieldHint} style={{ margin: 0 }}>{t.registered(dateOnly(it.created_at))}</p>}
        <h2 style={{ margin: '6px 0 0', fontSize: 21, lineHeight: 1.6, fontWeight: 700, whiteSpace: 'pre-wrap' }}>{it.original_text}</h2>
      </section>
      <IntentProgressPanel progress={progress} />
      {res.refreshError && <InlineNotice message={texts.agent.refreshFailed} onRetry={() => void res.reload()} />}
      {matched > 0 && (
        <section className={ui.section} style={{ paddingTop: 20, gap: 0 }} aria-label={t.candidates.title}>
          <p className={ui.note} style={{ marginBottom: 12 }}>
            {t.candidates.lead}
          </p>
          <CandidateList intentId={it.id} candidates={candidates} />
        </section>
      )}
      {/* 候補が並んでいる間は、どの出品者あてか分からないので出さない（質問は、候補ごとの購入の確認から） */}
      {!!it.conversation_id && matched === 0 && <Row label={texts.messages.open} to={`/messages/${it.conversation_id}`} />}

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
        {/* 購入したあとは、交渉の進め方は出さない（12/7） */}
        {editable && (
          <div style={{ padding: '16px 0', borderBottom: '1px solid var(--color-line)' }}>
            <div style={{ fontSize: 14, marginBottom: 10 }}>{texts.sell.style}</div>
            <StyleChoice value={it.negotiation_style} disabled={busy} onChange={(s) => void update({ negotiation_style: s })} />
          </div>
        )}
      </section>

      <section className={ui.section} style={{ gap: 10 }}>
        {error && (
          <p className={ui.error} role="alert">
            {error}
          </p>
        )}
        {editable && (
          <>
            <Link to={`/intents/${it.id}/edit`} className={ui.buttonOutline} style={{ minHeight: 48, fontSize: 14 }}>
              {t.edit}
            </Link>
            <button type="button" className={ui.buttonText} disabled={busy} onClick={() => void (it.status === 'paused' ? update({ paused: false }) : pause())}>
              {it.status === 'paused' ? t.resume : t.pause}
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
