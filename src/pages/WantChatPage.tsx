import { useEffect, useReducer, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { createIntent, getIntent, parseIntent, updateIntent, type OwnIntent } from '../api/intents'
import { restrictionOf } from '../api/items'
import { AgentLoading } from '../components/agent/Agent'
import { AgentSay, ChatLog, Composer, SayActions, Thinking, UserSay } from '../components/Chat'
import chat from '../components/chat.module.css'
import { CloseIcon } from '../components/icons'
import { Alert, AppHeader, ErrorState } from '../components/ui'
import ui from '../components/ui.module.css'
import { criteriaText, criterionText } from '../lib/intent'
import { parsePrice } from '../lib/price'
import { useResource } from '../lib/useResource'
import { canSend, initialWant, wantReducer, type WantAction, type WantState } from '../lib/wantFlow'
import { texts } from '../texts'

const t = texts.want

/** 探しものの対話（新しく登録する） */
export function WantChatPage() {
  return <WantChat />
}

/** 探しものの条件を変える。同じ対話を、今の条件から始める（候補が並んでいても変えられる。見つかった探しものだけ変えられない） */
export function WantEditPage() {
  const { id } = useParams()
  const res = useResource(() => getIntent(Number(id)), [id])
  const it = res.data
  if (!it)
    return (
      <div className={ui.page}>
        <AppHeader title={t.editTitle} back backTo={`/intents/${id}`} />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )
  if (it.status === 'fulfilled')
    return (
      <div className={ui.page}>
        <AppHeader title={t.editTitle} back backTo={`/intents/${id}`} />
        <p className={ui.empty}>{t.editLocked}</p>
      </div>
    )
  return <WantChat key={it.id} existing={it} />
}

/**
 * 探しものの対話。決まった手順（lib/wantFlow.ts）で進む。履歴は残さない。
 * 文章 → 条件にする → 条件を見せて直す →「この条件で探す」→「探しています」（件数は出さない。相手探しは裏で進む）
 */
function WantChat({ existing }: { existing?: OwnIntent }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [state, dispatch] = useReducer(wantReducer, existing, (e) =>
    initialWant(e ? { text: e.original_text, conditions: e.conditions, maxPrice: e.max_price } : undefined),
  )
  // 通信は、押したとき・送ったときに1回だけ行う（結果は手順に戻す）
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  })
  const step = (action: WantAction): WantState => {
    const next = wantReducer(latest.current, action)
    latest.current = next
    dispatch(action)
    return next
  }

  const parse = async (s: WantState) => {
    try {
      const r = await parseIntent(s.text)
      step({ type: 'parsed', conditions: r.conditions, budgetHint: r.budget_hint, restriction: r.restriction, issue: r.issue ?? null })
    } catch (e) {
      const restriction = e instanceof ApiError ? restrictionOf(e.data) : null
      if (restriction?.level === 'block') step({ type: 'parsed', conditions: s.conditions ?? emptyConditions, budgetHint: null, restriction })
      else step({ type: 'parseFailed', message: errorMessage(e) })
    }
  }
  const send = (text: string) => {
    const next = step({ type: 'send', text })
    if (next.step === 'parsing') void parse(next)
  }
  const retry = () => {
    const next = step({ type: 'retry' })
    if (next.step === 'parsing') void parse(next)
  }
  const submit = async () => {
    const s = step({ type: 'submit' })
    if (s.step !== 'submitting' || !s.conditions) return
    const body = { text: s.text, conditions: s.conditions, max_price: parsePrice(s.maxPrice) ?? 0 }
    try {
      if (existing) {
        await updateIntent(existing.id, body)
        navigate(`/intents/${existing.id}`, { replace: true })
        return
      }
      // 交渉の進め方は、省略すると「バランス」。あとから詳細の画面で変えられる
      const it = await createIntent({ ...body, negotiation_style: 'balanced' })
      step({ type: 'submitted', id: it.id })
    } catch (e) {
      step({ type: 'submitFailed', message: errorMessage(e), restriction: e instanceof ApiError ? restrictionOf(e.data) : null })
    }
  }

  // ホームの入力欄から来たときは、書いた文をそのまま送る（1回だけ）
  const handedOff = useRef(false)
  useEffect(() => {
    const text = (location.state as { text?: string } | null)?.text
    if (handedOff.current || existing || !text) return
    handedOff.current = true
    navigate('.', { replace: true, state: null })
    send(text)
    // 開いたときに1回だけ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 例文を押したら、入力欄に入れるだけ（送るのは本人が送るボタンを押したとき）。入力欄を作り直して、その文と一緒に開く
  const [preset, setPreset] = useState({ n: 0, text: '' })
  const error = state.error
  const errorText = !error ? '' : error.code === 'api' ? error.message : error.code === 'needPrice' ? t.needPrice : t.needText
  const busy = state.step === 'parsing' || state.step === 'submitting'

  return (
    <div className={ui.page}>
      <AppHeader title={existing ? t.editTitle : t.title} back backTo={existing ? `/intents/${existing.id}` : '/'} />
      <ChatLog watch={`${state.step}/${state.text.length}/${errorText}/${state.issue?.said ?? ''}`}>
        {!state.text && (
          <AgentSay>
            <p>{t.intro}</p>
            <p className={chat.small}>{t.examplesLabel}</p>
            <SayActions>
              {t.examples.map((ex) => (
                <button key={ex} type="button" className={ui.buttonOutline} disabled={busy} onClick={() => setPreset((p) => ({ n: p.n + 1, text: ex }))}>
                  {ex}
                </button>
              ))}
            </SayActions>
          </AgentSay>
        )}
        {state.text && <UserSay>{state.text}</UserSay>}

        {state.step === 'parsing' && (
          <AgentSay>
            <Thinking>{t.parsing}</Thinking>
          </AgentSay>
        )}

        {state.step === 'input' && error && (
          <AgentSay>
            <p role="alert">{errorText}</p>
            {error.code === 'api' && state.text && (
              <SayActions>
                <button type="button" className={ui.button} onClick={retry}>
                  {t.retry}
                </button>
              </SayActions>
            )}
          </AgentSay>
        )}

        {(state.step === 'conditions' || state.step === 'submitting') && state.conditions && (
          <AgentSay>
            <p>{existing ? t.editLead : t.conditionsLead}</p>
            <ConditionsCard state={state} dispatch={step} disabled={busy} />
            <p className={chat.small}>{t.addHint}</p>
            {existing && (existing.candidates?.length ?? 0) > 0 && <p className={chat.small}>{t.editCancels}</p>}
            {error && (
              <p className={ui.error} role="alert">
                {errorText}
              </p>
            )}
            <button type="button" className={ui.button} style={{ minHeight: 46 }} disabled={busy} onClick={() => void submit()}>
              {state.step === 'submitting' ? t.submitting : existing ? t.editSubmit : t.submit}
            </button>
          </AgentSay>
        )}

        {/* 探しものとして受け付けない文（AI への指示・無料で欲しい・あいさつ など）には、理由を返す。12/12 */}
        {state.issue && (state.step === 'input' || state.step === 'conditions') && (
          <>
            <UserSay>{state.issue.said}</UserSay>
            <AgentSay>
              <p role="alert">{t.issues[state.issue.code] ?? t.issueFallback}</p>
              {(state.issue.code === 'sell' || state.issue.code === 'question') && (
                <SayActions>
                  <Link to={state.issue.code === 'sell' ? '/sell/new' : '/ask'} className={ui.buttonOutline}>
                    {state.issue.code === 'sell' ? t.toSell : t.toAsk}
                  </Link>
                </SayActions>
              )}
            </AgentSay>
          </>
        )}

        {state.step === 'blocked' && (
          <AgentSay>
            <Alert title={t.blockedTitle}>
              <span>
                {state.blocked?.label && <b>{state.blocked.label}</b>}
                {state.blocked?.label && texts.common.colon}
                {state.blocked?.message || t.blockedFallback}
              </span>
              <Link to="/help/restrictions">{t.seeRestrictions}</Link>
            </Alert>
            <SayActions>
              <button type="button" className={ui.buttonOutline} onClick={() => step({ type: 'restart' })}>
                {t.restart}
              </button>
            </SayActions>
          </AgentSay>
        )}

        {state.step === 'done' && (
          <AgentSay>
            <p>{t.done}</p>
            <Link to="/wants" className={chat.statusLink}>
              <span>{t.doneStatus}</span>
              <span>{t.toTab} ›</span>
            </Link>
            <p className={chat.small}>{t.doneNote}</p>
          </AgentSay>
        )}
      </ChatLog>

      {canSend(state) && (
        <Composer
          key={preset.n}
          initialText={preset.text}
          placeholder={state.conditions ? t.composerMore : t.composer}
          label={t.composerLabel}
          onSend={send}
          autoFocus={preset.n > 0 || (!existing && !state.text)}
        />
      )}
    </div>
  )
}

const emptyConditions = { category_id: 0, required: [], preferred: [], desired_condition: 'good' as const, summary: '' }

type Editing = 'required' | 'preferred' | 'price' | null

/** 条件の表。行を押すと、その行を直せる（条件を外す・金額を入れる） */
function ConditionsCard({ state, dispatch, disabled }: { state: WantState; dispatch: (a: WantAction) => unknown; disabled: boolean }) {
  const [editing, setEditing] = useState<Editing>(null)
  const c = state.conditions
  if (!c) return null
  const toggle = (k: Editing) => setEditing((e) => (e === k ? null : k))
  const list = (k: 'required' | 'preferred') => (
    <>
      <button type="button" className={chat.editRow} aria-expanded={editing === k} disabled={disabled} onClick={() => toggle(k)}>
        <span className={chat.editKey}>{t[k]}</span>
        <span className={chat.editValue}>{criteriaText(c[k])}</span>
      </button>
      {editing === k && c[k].length > 0 && (
        <div className={chat.editor}>
          <div className={chat.chips}>
            {c[k].map((x, i) => (
              <button key={`${i}-${x.key}-${x.value}`} type="button" className={chat.chip} aria-label={t.removeCondition(criterionText(x))} onClick={() => dispatch({ type: 'removeCriterion', list: k, index: i })}>
                {criterionText(x)}
                <CloseIcon />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
  return (
    <div className={ui.table}>
      {list('required')}
      {list('preferred')}
      <label className={chat.editRow} style={{ alignItems: 'center', cursor: 'text' }}>
        <span className={chat.editKey}>
          {t.maxPrice}
          <br />
          <span className={chat.hint}>{t.hidden}</span>
        </span>
        <span className={ui.priceBox} style={{ flex: '0 1 150px', minHeight: 44 }}>
          ¥
          <input
            inputMode="numeric"
            value={state.maxPrice}
            disabled={disabled}
            aria-invalid={state.error?.code === 'needPrice'}
            style={{ minHeight: 40, width: '100%', fontWeight: 700, color: 'var(--color-text)' }}
            onChange={(e) => dispatch({ type: 'setPrice', value: e.target.value })}
          />
        </span>
      </label>
    </div>
  )
}
