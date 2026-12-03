import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { createIntent, parseIntent, type Criterion, type CriterionOp, type IntentConditions } from '../api/intents'
import { getCategories, type Category, type Condition, type NegotiationStyle } from '../api/items'
import { AgentPath } from '../components/agent/Agent'
import { AppHeader, BottomAction, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { criterionText } from '../lib/intent'
import { texts } from '../texts/ja'

const t = texts.intents
const CONDITIONS = Object.keys(texts.conditions) as Condition[]
const STYLES = Object.keys(texts.styles) as NegotiationStyle[]

/** 探しものの登録（X1）。文章 →「条件にする」→ 確かめて直す → 金額 → 登録 */
export function IntentNewPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [text, setText] = useState('')
  const [conds, setConds] = useState<IntentConditions | null>(null)
  const [maxPrice, setMaxPrice] = useState('')
  const [style, setStyle] = useState<NegotiationStyle>('balanced')
  const [busy, setBusy] = useState<'' | 'parse' | 'submit'>('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState({ label: '', value: '', op: 'contains' as CriterionOp, list: 'required' as 'required' | 'preferred' })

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

  // カテゴリの項目にない条件を、自由項目として足す
  const addCriterion = () => {
    const label = draft.label.trim().slice(0, 20)
    const value = draft.value.trim().slice(0, 50)
    if (!label || !value) return
    const c: Criterion = { key: 'custom', label, op: draft.op, value }
    setConds((p) => (p ? { ...p, [draft.list]: [...p[draft.list], c] } : p))
    setDraft({ ...draft, label: '', value: '' })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!conds) return
    setError('')
    const price = Number(maxPrice.replace(/[,，\s]/g, ''))
    if (!Number.isInteger(price) || price < 300) return setError(t.needPrice)
    setBusy('submit')
    try {
      const it = await createIntent({ text: text.trim(), conditions: conds, max_price: price, negotiation_style: style })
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
        <button type="button" className={ui.iconButton} aria-label={`${criterionText(c)}　${t.removeCondition}`} onClick={() => removeCriterion(list, c)}>
          ×
        </button>
      </li>
    ))

  return (
    <form onSubmit={submit} noValidate>
      <AppHeader title={t.newTitle} back />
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
            <label className={ui.field}>
              {texts.sell.category}
              <select
                className={ui.select}
                value={conds.category_id}
                onChange={(e) => setConds({ ...conds, category_id: Number(e.target.value), required: [], preferred: [] })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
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
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16 }}>
                  <label className={ui.field}>
                    {t.addLabel}
                    <input className={ui.input} value={draft.label} maxLength={20} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
                  </label>
                  <label className={ui.field}>
                    {t.addValue}
                    <input className={ui.input} value={draft.value} maxLength={50} onChange={(e) => setDraft({ ...draft, value: e.target.value })} />
                  </label>
                  <label className={ui.field}>
                    {t.addOp}
                    <select className={ui.select} value={draft.op} onChange={(e) => setDraft({ ...draft, op: e.target.value as CriterionOp })}>
                      {(Object.keys(t.opLabels) as CriterionOp[]).map((op) => (
                        <option key={op} value={op}>
                          {t.opLabels[op]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={ui.field}>
                    {t.conditions}
                    <select
                      className={ui.select}
                      value={draft.list}
                      onChange={(e) => setDraft({ ...draft, list: e.target.value as 'required' | 'preferred' })}
                    >
                      <option value="required">{t.addAsRequired}</option>
                      <option value="preferred">{t.addAsPreferred}</option>
                    </select>
                  </label>
                </div>
                <button type="button" className={ui.buttonOutline} disabled={!draft.label.trim() || !draft.value.trim()} onClick={addCriterion}>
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
              {busy === 'submit' ? t.submitting : t.submit}
            </button>
          )}
        </BottomAction>
      )}
    </form>
  )
}
