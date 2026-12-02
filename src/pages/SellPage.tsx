import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import {
  analyzeItem,
  createItem,
  getCategories,
  uploadImage,
  type AnalyzeResult,
  type Attribute,
  type Category,
  type Condition,
  type ImageKind,
  type NegotiationStyle,
} from '../api/items'
import { PhotoSlots, type Slot } from '../components/PhotoSlots'
import { AppHeader, BottomAction, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { prepareImage } from '../lib/image'
import { texts } from '../texts/ja'

const t = texts.sell
const KINDS: ImageKind[] = ['main', 'label', 'damage', 'accessory']
const CONDITIONS = Object.keys(texts.conditions) as Condition[]
const STYLES = Object.keys(texts.styles) as NegotiationStyle[]
/** 出品画面に常に出す項目。ほかは「そのほかの項目」にたたむ */
const MAIN_KEYS = ['model', 'damage', 'accessories']
const COMMON_KEYS = ['damage', 'accessories']

type Photo = { imageId?: string; previewUrl: string; uploading: boolean }

const unknownAttr = (key: string): Attribute => ({ key, value: null, verification_status: 'unknown', source: null })

/** 出品する（M2）。写真を追加すると読み取り（M5）が走り、手で直していない項目を埋める */
export function SellPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [photos, setPhotos] = useState<Partial<Record<ImageKind, Photo>>>({})
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [condition, setCondition] = useState<Condition>('good')
  const [attrs, setAttrs] = useState<Record<string, Attribute>>({})
  const [description, setDescription] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [style, setStyle] = useState<NegotiationStyle>('balanced')
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // 出品者が手で直した項目（読み取りで上書きしない）。非同期の処理からは ref、描画には state を使う
  const edited = useRef(new Set<string>())
  const [editedView, setEditedView] = useState<ReadonlySet<string>>(new Set())
  const markEdited = (key: string) => {
    edited.current.add(key)
    setEditedView(new Set(edited.current))
  }
  const photosRef = useRef<Partial<Record<ImageKind, Photo>>>({})
  const updatePhotos = (next: Partial<Record<ImageKind, Photo>>) => {
    photosRef.current = next
    setPhotos(next)
  }
  const idsOf = (p: Partial<Record<ImageKind, Photo>>) =>
    KINDS.map((k) => p[k]?.imageId).filter((x): x is string => !!x)
  const analyzedDescription = useRef('')
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    getCategories().then(setCategories, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const category = categories.find((c) => c.id === categoryId) ?? null
  const keys = useMemo(() => (category ? [...category.attribute_keys, ...COMMON_KEYS] : COMMON_KEYS), [category])
  const imageIds = idsOf(photos)

  const runAnalyze = (ids: string[], desc: string) => {
    if (ids.length === 0) return
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    analyzedDescription.current = desc
    setAnalyzing(true)
    setNotice('')
    analyzeItem(ids, desc, ctrl.signal)
      .then((r) => {
        setAnalysis(r)
        if (!edited.current.has('category')) setCategoryId(r.category_id)
        if (!edited.current.has('name') && r.name) setName(r.name)
        if (!edited.current.has('condition')) setCondition(r.condition)
        setAttrs((prev) => {
          const next = { ...prev }
          for (const a of r.attributes) if (!edited.current.has(a.key)) next[a.key] = a
          return next
        })
      })
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setNotice(e instanceof ApiError ? e.message : t.analyzeFailed)
      })
      .finally(() => {
        if (abort.current === ctrl) setAnalyzing(false)
      })
  }

  const descriptionRef = useRef('')

  // 写真を追加・削除したら読み取り直す
  const pick = async (kind: ImageKind, file: File) => {
    setError('')
    try {
      const blob = await prepareImage(file)
      const previewUrl = URL.createObjectURL(blob)
      updatePhotos({ ...photosRef.current, [kind]: { previewUrl, uploading: true } })
      const res = await uploadImage(kind, blob)
      const next = { ...photosRef.current, [kind]: { imageId: res.image_id, previewUrl, uploading: false } }
      updatePhotos(next)
      runAnalyze(idsOf(next), descriptionRef.current)
    } catch (e) {
      updatePhotos({ ...photosRef.current, [kind]: undefined })
      setError(e instanceof ApiError ? e.message : t.photoFailed)
    }
  }

  const remove = (kind: ImageKind) => {
    const next = { ...photosRef.current, [kind]: undefined }
    updatePhotos(next)
    runAnalyze(idsOf(next), descriptionRef.current)
  }

  const setAttrValue = (key: string, value: string) => {
    markEdited(key)
    setAttrs((prev) => ({
      ...prev,
      [key]: value.trim()
        ? { key, value, verification_status: 'user_confirmed', source: 'user' }
        : unknownAttr(key),
    }))
  }

  const slots: Slot[] = KINDS.map((kind) => ({ kind, previewUrl: photos[kind]?.previewUrl, uploading: photos[kind]?.uploading }))
  const uploading = KINDS.some((k) => photos[k]?.uploading)
  const labelHint = analysis?.photo_hint || (category?.prompt_label_photo && !photos.label ? t.labelPhotoHint : '')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const price = Number(minPrice.replace(/[,，\s]/g, ''))
    if (!photos.main?.imageId) return setError(t.needPhoto)
    if (!name.trim()) return setError(t.needName)
    if (!categoryId) return setError(texts.errors.required + `（${t.category}）`)
    if (!Number.isInteger(price) || price < 300) return setError(t.needPrice)
    setSubmitting(true)
    try {
      const item = await createItem({
        image_ids: imageIds,
        category_id: categoryId,
        name: name.trim(),
        condition,
        description: description.trim(),
        attributes: keys.map((k) => attrs[k] ?? unknownAttr(k)),
        min_price: price,
        negotiation_style: style,
      })
      navigate(`/items/${item.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : texts.errors.unknown)
      setSubmitting(false)
    }
  }

  const attrField = (key: string) => {
    const a = attrs[key]
    const src = a?.source && a.source !== 'user' ? t.sources[a.source] : ''
    const missing = !a?.value && analysis?.missing_keys.includes(key)
    return (
      <label key={key} className={ui.field}>
        <span className={ui.labelRow}>
          {texts.attributes[key] ?? key}
          {src && (
            <span className={ui.tag}>
              {src}
              {a?.verification_status === 'inferred' && t.inferredSuffix}
            </span>
          )}
          {missing && <span className={ui.tagMissing}>{t.notEntered}</span>}
        </span>
        <input className={ui.input} value={a?.value ?? ''} onChange={(e) => setAttrValue(key, e.target.value)} maxLength={255} />
      </label>
    )
  }

  const mainKeys = keys.filter((k) => MAIN_KEYS.includes(k))
  const otherKeys = keys.filter((k) => !MAIN_KEYS.includes(k))

  return (
    <form onSubmit={submit} noValidate>
      <AppHeader title={t.title} back />

      <SectionBand>{t.photos}</SectionBand>
      <div className={ui.section}>
        <PhotoSlots slots={slots} onPick={(k, f) => void pick(k, f)} onRemove={remove} />
        {labelHint && <p className={ui.note}>{labelHint}</p>}
      </div>

      <SectionBand>
        {t.item}
        {analyzing && <span className={ui.tag}>{t.analyzing}</span>}
      </SectionBand>
      <div className={ui.section}>
        {notice && <p className={ui.warn}>{notice}</p>}
        {analysis?.prohibited && <p className={ui.warn}>{t.prohibited}</p>}
        {analysis?.multiple_items && <p className={ui.warn}>{t.multipleItems}</p>}
        <label className={ui.field}>
          <span className={ui.labelRow}>
            {t.name}
            {analysis && !editedView.has('name') && name && <span className={ui.tag}>{t.sources.photo}</span>}
          </span>
          <input
            className={ui.input}
            value={name}
            maxLength={100}
            onChange={(e) => {
              markEdited('name')
              setName(e.target.value)
            }}
          />
        </label>
        <label className={ui.field}>
          {t.category}
          <select
            className={ui.select}
            value={categoryId ?? ''}
            onChange={(e) => {
              markEdited('category')
              setCategoryId(Number(e.target.value) || null)
            }}
          >
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className={ui.field}>
          <span className={ui.labelRow}>
            {t.condition}
            {analysis && !editedView.has('condition') && <span className={ui.tag}>{t.sources.photo}</span>}
          </span>
          <select
            className={ui.select}
            value={condition}
            onChange={(e) => {
              markEdited('condition')
              setCondition(e.target.value as Condition)
            }}
          >
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {texts.conditions[c]}
              </option>
            ))}
          </select>
        </label>
        {mainKeys.map(attrField)}
        {otherKeys.length > 0 && (
          <details className={ui.details}>
            <summary>
              {t.otherAttributes}（{otherKeys.length}）
            </summary>
            <div className={ui.fieldGroup}>{otherKeys.map(attrField)}</div>
          </details>
        )}
        <label className={ui.field}>
          {t.description}
          <textarea
            className={ui.textarea}
            value={description}
            maxLength={2000}
            placeholder={t.descriptionPlaceholder}
            onChange={(e) => {
              descriptionRef.current = e.target.value
              setDescription(e.target.value)
            }}
            onBlur={() => {
              if (imageIds.length > 0 && description !== analyzedDescription.current) runAnalyze(imageIds, description)
            }}
          />
        </label>
        <p className={ui.note}>{t.hint}</p>
      </div>

      <SectionBand>{t.price}</SectionBand>
      <div className={ui.section}>
        <label className={ui.field}>
          {t.minPrice}
          <span className={ui.priceBox}>
            ¥
            <input
              className={ui.input}
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value.replace(/[^\d,]/g, ''))}
            />
          </span>
          <span className={ui.fieldHint}>{t.minPriceHint}</span>
        </label>
      </div>

      <SectionBand>{t.style}</SectionBand>
      <div className={ui.section} role="radiogroup" aria-label={t.style}>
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

      <BottomAction>
        {error && <p className={ui.error} style={{ marginBottom: 8 }}>{error}</p>}
        <button className={ui.button} disabled={submitting || uploading || analysis?.prohibited}>
          {submitting ? t.submitting : t.submit}
        </button>
      </BottomAction>
    </form>
  )
}
