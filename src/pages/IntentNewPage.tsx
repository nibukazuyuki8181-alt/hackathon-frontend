import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { createIntent, getIntent, parseIntent, updateIntent, type Criterion, type IntentConditions, type OwnIntent } from '../api/intents'
import { getCategories, type Category, type Condition, type NegotiationStyle } from '../api/items'
import { AgentLoading, AgentPath } from '../components/agent/Agent'
import { AppHeader, BottomAction, Empty, SectionBand } from '../components/ui'
import { CategorySelect } from '../components/CategorySelect'
import ui from '../components/ui.module.css'
import { criterionText } from '../lib/intent'
import { getPrefs } from '../lib/prefs'
import { texts } from '../texts'

const t = texts.intents
const CONDITIONS = Object.keys(texts.conditions) as Condition[]
const STYLES = Object.keys(texts.styles) as NegotiationStyle[]

/** 探しものの登録（X1）。文章 →「条件にする」→ 確かめて直す → 金額 → 登録 */
export function IntentNewPage() {
  return <IntentForm />
}

/** 探しものの変更。登録と同じ画面で、今の内容から直す（交渉中は変えられない） */
export function IntentEditPage() {
  const { id } = useParams()
  const [it, setIt] = useState<OwnIntent | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    getIntent(Number(id)).then(setIt, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [id])
  if (error || (it && it.status !== 'active' && it.status !== 'paused'))
    return (
      <>
        <AppHeader title={t.editTitle} back />
        <Empty>{error || t.editLocked}</Empty>
      </>
    )
  if (!it)
    return (
      <>
        <AppHeader title={t.editTitle} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )
  return <IntentForm key={it.id} existing={it} />
}

function IntentForm({ existing }: { existing?: OwnIntent }) {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [text, setText] = useState(existing?.original_text ?? '')
  const [conds, setConds] = useState<IntentConditions | null>(existing?.conditions ?? null)
  const [maxPrice, setMaxPrice] = useState(existing ? String(existing.max_price) : '')
  const [style, setStyle] = useState<NegotiationStyle>(() => existing?.negotiation_style ?? getPrefs().defaultStyle)
  const [busy, setBusy] = useState<'' | 'parse' | 'submit'>('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState({ text: '', list: 'required' as 'required' | 'preferred' })

  useEffect(() => {
    getCategories().then(setCategories, () => {})
  }, [])

  const parse = async () => {
    setError('')
    if (!text.trim()) return setError(t.needText)
    setBusy('parse')
    try {
      const r = await parseIntent(text.trim())
      setConds(r.conditions)
      if (r.budget_hint && !maxPrice) setMaxPrice(String(r.budget_hint))
    } catch (e) {
      setError(e instanceof ApiError ? e.message : texts.errors.unknown)
    } finally {
      setBusy('')
    }
  }

  const removeCriterion = (list: 'required' | 'preferred', c: Criterion) =>
    setConds((p) => (p ? { ...p, [list]: p[list].filter((x) => x !== c) } : p))

  // 自由記述の条件を、自由項目「希望」として足す（一致の判定で Gemini が出品と照らし合わせる）
  const addCriterion = () => {
    const value = draft.text.trim().slice(0, 50)
    if (!value) return
    const c: Criterion = { key: 'custom', label: t.freeLabel, op: 'eq', value }
    setConds((p) => (p ? { ...p, [draft.list]: [...p[draft.list], c] } : p))
    setDraft({ ...draft, text: '' })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!conds) return
    setError('')
    const price = Number(maxPrice.replace(/[,，\s]/g, ''))
    if (!Number.isInteger(price) || price < 300) return setError(t.needPrice)
    if (!text.trim()) return setError(t.needText)
    setBusy('submit')
    try {
      const body = { text: text.trim(), conditions: conds, max_price: price, negotiation_style: style }
      if (existing) {
        await updateIntent(existing.id, body)
        navigate(`/intents/${existing.id}`, { replace: true })
        return
      }
      const it = await createIntent(body)
      navigate(`/intents/${it.id}/listed`, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : texts.errors.unknown)
      setBusy('')
    }
  }

  const criteria = (list: 'required' | 'preferred') =>
    conds?.[list].map((c) => (
      <li key={`${c.key}/${c.label ?? ''}/${c.op}`} className={ui.row} style={{ padding: 0, minHeight: 48 }}>
        <span>{criterionText(c)}</span>
        <button type="button" className={ui.iconButton} aria-label={`${criterionText(c)}${texts.common.gap}${t.removeCondition}`} onClick={() => removeCriterion(list, c)}>
          ×
        </button>
      </li>
    ))

  return (
    <form onSubmit={submit} noValidate>
      <AppHeader title={existing ? t.editTitle : t.newTitle} back />
      {existing && (
        <p className={ui.note} style={{ padding: '16px var(--gutter) 0' }}>
          {t.editNote}
        </p>
      )}
      <SectionBand>{t.text}</SectionBand>
      <div className={ui.section}>
        <textarea
          className={ui.textarea}
          aria-label={t.text}
          value={text}
          maxLength={1000}
          placeholder={t.textPlaceholder}
          onChange={(e) => setText(e.target.value)}
        />
        <p className={ui.note}>{t.textHint}</p>
        {busy === 'parse' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className={ui.note} role="status">
              {t.parsing}
            </span>
            <AgentPath mode="run" label={t.parsing} />
          </div>
        ) : (
          <button type="button" className={conds ? ui.buttonOutline : ui.button} onClick={() => void parse()}>
            {conds ? t.reparse : t.parse}
          </button>
        )}
      </div>

      {conds && (
        <>
          <SectionBand>{t.conditions}</SectionBand>
          <div className={ui.section}>
            {conds.summary && (
              <p style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 16, letterSpacing: '0.1em', lineHeight: 1.8 }}>{conds.summary}</p>
            )}
            <div className={ui.field}>
              {texts.sell.category}
              <CategorySelect
                categories={categories}
                value={conds.category_id}
                allowParent
                onChange={(id) => id != null && setConds({ ...conds, category_id: id, required: [], preferred: [] })}
              />
            </div>
            {conds.required.length + conds.preferred.length === 0 && <p className={ui.note}>{t.noConditions}</p>}
            {conds.required.length > 0 && (
              <div className={ui.field}>
                {t.required}
                <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>{criteria('required')}</ul>
              </div>
            )}
            {conds.preferred.length > 0 && (
              <div className={ui.field}>
                {t.preferred}
                <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>{criteria('preferred')}</ul>
              </div>
            )}
            <details className={ui.details}>
              <summary>{t.addCondition}</summary>
              <div className={ui.fieldGroup}>
                <p className={ui.note}>{t.addConditionHint}</p>
                <label className={ui.field}>
                  {t.addText}
                  <input
                    className={ui.input}
                    value={draft.text}
                    maxLength={50}
                    placeholder={t.addPlaceholder}
                    onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addCriterion()
                      }
                    }}
                  />
                </label>
                <div role="radiogroup" aria-label={t.conditions} style={{ display: 'flex', gap: 24 }}>
                  {(['required', 'preferred'] as const).map((l) => (
                    <label key={l} className={ui.radioRow} style={{ padding: 0 }}>
                      <input type="radio" name="addList" checked={draft.list === l} onChange={() => setDraft({ ...draft, list: l })} />
                      <span>{l === 'required' ? t.addAsRequired : t.addAsPreferred}</span>
                    </label>
                  ))}
                </div>
                <button type="button" className={ui.buttonOutline} disabled={!draft.text.trim()} onClick={addCriterion}>
                  {t.addSubmit}
                </button>
              </div>
            </details>
            <label className={ui.field}>
              {t.desiredCondition}
              <select
                className={ui.select}
                value={conds.desired_condition}
                onChange={(e) => setConds({ ...conds, desired_condition: e.target.value as Condition })}
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {texts.conditions[c]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <SectionBand>{texts.sell.price}</SectionBand>
          <div className={ui.section}>
            <label className={ui.field}>
              {t.maxPrice}
              <span className={ui.priceBox}>
                ¥
                <input
                  className={ui.input}
                  inputMode="numeric"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value.replace(/[^\d,]/g, ''))}
                />
              </span>
              <span className={ui.fieldHint}>{t.maxPriceHint}</span>
            </label>
          </div>

          <SectionBand>{texts.sell.style}</SectionBand>
          <div className={ui.section} role="radiogroup" aria-label={texts.sell.style} style={{ gap: 0 }}>
            {STYLES.map((s) => (
              <label key={s} className={ui.radioRow}>
                <input type="radio" name="style" checked={style === s} onChange={() => setStyle(s)} />
                <span>
                  {texts.styles[s].label}
                  <small>{texts.styles[s].description}</small>
                </span>
              </label>
            ))}
          </div>
        </>
      )}

      {(conds || error) && (
        <BottomAction>
          {error && (
            <p className={ui.error} style={{ marginBottom: 8 }}>
              {error}
            </p>
          )}
          {conds && (
            <button className={ui.button} disabled={busy !== ''}>
              {busy === 'submit' ? (existing ? t.editSubmitting : t.submitting) : existing ? t.editSubmit : t.submit}
            </button>
          )}
        </BottomAction>
      )}
    </form>
  )
}
