import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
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
import type { ShippingMethod, ShippingPayer } from '../api/trade'
import { ShippingFields } from '../components/ShippingFields'
import { createDraft, deleteDraft, getDraft, updateDraft, type DraftData } from '../api/drafts'
import { AgentSearching } from '../components/agent/Agent'
import { PhotoSlots, type PhotoTile } from '../components/PhotoSlots'
import { AppHeader, BottomAction, SectionBand } from '../components/ui'
import { CategorySelect } from '../components/CategorySelect'
import ui from '../components/ui.module.css'
import { prepareImage } from '../lib/image'
import { getPrefs } from '../lib/prefs'
import { texts } from '../texts/ja'

const t = texts.sell
const KINDS: ImageKind[] = ['main', 'label', 'damage', 'accessory']
const CONDITIONS = Object.keys(texts.conditions) as Condition[]
const STYLES = Object.keys(texts.styles) as NegotiationStyle[]
/** 出品画面に常に出す項目。ほかは「そのほかの項目」にたたむ */
const MAIN_KEYS = ['model', 'damage', 'accessories']
const COMMON_KEYS = ['damage', 'accessories']

type Photo = PhotoTile & { imageId?: string }
/** 1つの商品に付けられる写真の上限（バックエンドと同じ） */
const MAX_PHOTOS = 20

const unknownAttr = (key: string): Attribute => ({ key, value: null, verification_status: 'unknown', source: null })

/** 出品する（M2）。写真を追加すると読み取り（M5）が走り、手で直していない項目を埋める */
export function SellPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [draftId, setDraftId] = useState<number | null>(() => Number(params.get('draft')) || null)
  const [draftBusy, setDraftBusy] = useState(false)
  const [draftMsg, setDraftMsg] = useState('')
  const [shipMethod, setShipMethod] = useState<ShippingMethod>('undecided')
  const [shipPayer, setShipPayer] = useState<ShippingPayer>('seller')
  const [categories, setCategories] = useState<Category[]>([])
  const [photos, setPhotos] = useState<Photo[]>([])
  // 特集の「出品する」から来たときは、その分類を選んだ状態で始める（読み取りで上書きしない）
  const [categoryId, setCategoryId] = useState<number | null>(() => Number(params.get('category')) || null)
  const [name, setName] = useState('')
  const [condition, setCondition] = useState<Condition>('good')
  const [attrs, setAttrs] = useState<Record<string, Attribute>>({})
  const [description, setDescription] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [style, setStyle] = useState<NegotiationStyle>(() => getPrefs().defaultStyle)
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // 出品者が手で直した項目（読み取りで上書きしない）。非同期の処理からは ref、描画には state を使う
  const edited = useRef(new Set<string>(params.get('category') ? ['category'] : []))
  const [editedView, setEditedView] = useState<ReadonlySet<string>>(() => new Set(params.get('category') ? ['category'] : []))
  const markEdited = (key: string) => {
    edited.current.add(key)
    setEditedView(new Set(edited.current))
  }
  const photosRef = useRef<Photo[]>([])
  const updatePhotos = (fn: (prev: Photo[]) => Photo[]) => {
    photosRef.current = fn(photosRef.current)
    setPhotos(photosRef.current)
  }
  // 種類の順（本体→型番ラベル→傷や汚れ→付属品）、同じ種類の中は追加した順
  const idsOf = (p: Photo[]) =>
    KINDS.flatMap((k) => p.filter((x) => x.kind === k && x.imageId).map((x) => x.imageId as string))
  const analyzedDescription = useRef('')
  const descriptionRef = useRef('')
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    getCategories().then(setCategories, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  // 下書きから開いたときは、保存した内容と写真を戻す（読み取りはやり直さない）
  useEffect(() => {
    const id = Number(params.get('draft'))
    if (!id) return
    getDraft(id).then(
      (d) => {
        const data = d.data
        if (!data) return
        const restored: Photo[] = d.images.map((img) => ({ localId: img.id, kind: img.kind, previewUrl: img.url, uploading: false, imageId: img.id }))
        photosRef.current = restored
        setPhotos(restored)
        setName(data.name ?? '')
        setCategoryId(data.category_id ?? null)
        if (data.condition) setCondition(data.condition)
        setDescription(data.description ?? '')
        descriptionRef.current = data.description ?? ''
        setMinPrice(data.min_price ?? '')
        if (data.style) setStyle(data.style)
        setAttrs(data.attributes ?? {})
        edited.current = new Set(data.edited ?? [])
        setEditedView(new Set(edited.current))
        if (restored.length < (data.photos?.length ?? 0)) setNotice(texts.drafts.photoGone)
      },
      () => setError(texts.drafts.loadFailed),
    )
    // 開いたときに1回だけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveDraft = async () => {
    setError('')
    setDraftMsg('')
    setDraftBusy(true)
    const data: DraftData = {
      name,
      category_id: categoryId,
      condition,
      description,
      min_price: minPrice,
      style,
      attributes: attrs,
      edited: [...edited.current],
      photos: KINDS.flatMap((k) => photosRef.current.filter((x) => x.kind === k && x.imageId).map((x) => ({ image_id: x.imageId as string, kind: k }))),
    }
    try {
      const d = draftId ? await updateDraft(draftId, data) : await createDraft(data)
      setDraftId(d.id)
      setParams({ draft: String(d.id) }, { replace: true })
      setDraftMsg(texts.drafts.saved)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : texts.errors.unknown)
    } finally {
      setDraftBusy(false)
    }
  }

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


  // 写真を追加・削除したら読み取り直す（まとめて選んだときは、全部送り終えてから1回）
  const pick = async (kind: ImageKind, files: File[]) => {
    setError('')
    const room = MAX_PHOTOS - photosRef.current.length
    if (files.length > room) setError(t.photoLimit)
    const results = await Promise.all(
      files.slice(0, Math.max(0, room)).map(async (file) => {
        const localId = crypto.randomUUID()
        try {
          const blob = await prepareImage(file)
          const previewUrl = URL.createObjectURL(blob)
          updatePhotos((p) => [...p, { localId, kind, previewUrl, uploading: true }])
          const res = await uploadImage(kind, blob)
          updatePhotos((p) => p.map((x) => (x.localId === localId ? { ...x, imageId: res.image_id, uploading: false } : x)))
          return true
        } catch (e) {
          updatePhotos((p) => p.filter((x) => x.localId !== localId))
          setError(e instanceof ApiError ? e.message : t.photoFailed)
          return false
        }
      }),
    )
    if (results.some(Boolean)) runAnalyze(idsOf(photosRef.current), descriptionRef.current)
  }

  const remove = (localId: string) => {
    updatePhotos((p) => p.filter((x) => x.localId !== localId))
    runAnalyze(idsOf(photosRef.current), descriptionRef.current)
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

  const uploading = photos.some((p) => p.uploading)
  const hasLabel = photos.some((p) => p.kind === 'label')
  const labelHint =
    analysis?.photo_hint || (getPrefs().labelHint && category?.prompt_label_photo && !hasLabel ? t.labelPhotoHint : '')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const priceText = minPrice.replace(/[,，\s]/g, '')
    const price = priceText === '' ? null : Number(priceText)
    if (!photos.some((p) => p.kind === 'main' && p.imageId)) return setError(t.needPhoto)
    if (!name.trim()) return setError(t.needName)
    if (!categoryId) return setError(texts.errors.required + `（${t.category}）`)
    if (!category?.leaf) return setError(texts.category.needLeaf)
    if (price !== null && (!Number.isInteger(price) || price < 300)) return setError(t.needPrice)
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
        shipping_method: shipMethod,
        shipping_payer: shipPayer,
      })
      if (draftId) await deleteDraft(draftId).catch(() => {})
      navigate(`/items/${item.id}/listed`, { replace: true })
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
      <AppHeader
        title={t.title}
        back
        right={
          <Link to="/guide/sell" style={{ fontSize: 11, letterSpacing: '0.08em', color: 'var(--color-text-sub)' }}>
            {texts.guide.title}
          </Link>
        }
      />

      <SectionBand>{t.photos}</SectionBand>
      <div className={ui.section}>
        <PhotoSlots photos={photos} max={MAX_PHOTOS} onPick={(k, f) => void pick(k, f)} onRemove={remove} />
        {analyzing && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            <AgentSearching photoUrl={photos.find((p) => p.kind === 'main')?.previewUrl} label={t.analyzing} />
            <span className={ui.note} role="status">
              {t.analyzing}
            </span>
          </div>
        )}
        {labelHint && <p className={ui.note}>{labelHint}</p>}
      </div>

      <SectionBand>{t.item}</SectionBand>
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
        <div className={ui.field}>
          {t.category}
          <CategorySelect
            categories={categories}
            value={categoryId}
            onChange={(id) => {
              markEdited('category')
              setCategoryId(id)
            }}
          />
        </div>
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
          <span className={ui.labelRow}>
            {t.minPrice}
            <span className={ui.tag}>{t.minPriceOptional}</span>
          </span>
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

      <SectionBand>{texts.shipping.method}</SectionBand>
      <div className={ui.section}>
        <ShippingFields
          method={shipMethod}
          payer={shipPayer}
          onChange={(m, p) => {
            setShipMethod(m)
            setShipPayer(p)
          }}
        />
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
        {draftMsg && !error && (
          <p className={ui.note} style={{ margin: '0 0 8px', textAlign: 'center' }} role="status">
            {draftMsg}
          </p>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
          <button type="button" className={ui.buttonOutline} disabled={draftBusy || submitting || uploading} onClick={() => void saveDraft()}>
            {draftBusy ? texts.drafts.saving : texts.drafts.save}
          </button>
          <button className={ui.button} disabled={submitting || uploading || analysis?.prohibited}>
            {submitting ? t.submitting : t.submit}
          </button>
        </div>
      </BottomAction>
    </form>
  )
}
