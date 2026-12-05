import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { addItemImages, restrictionOf, updateItem, uploadImage, type ImageKind, type OwnItem, type Restriction } from '../api/items'
import { prepareImage } from '../lib/image'
import { findAttribute, resolveConflict, resultKind, roomFor, type AddPhotosResult, type PhotoConflict } from '../lib/itemPhotos'
import { texts } from '../texts'
import { Thinking } from './Chat'
import { Alert } from './ui'
import ui from './ui.module.css'

const t = texts.itemDetail
const KINDS: ImageKind[] = ['main', 'label', 'damage', 'accessory']
const label = (key: string) => texts.attributes[key] ?? key

/**
 * 出品した商品に、あとから写真を足す。種類を選ぶ → 写真を選ぶ → 縮めて送る（出品のときと同じ）→ 出品に足す。
 * 足した写真だけが読み取られ、未確認の項目が埋まる。結果（確認できた項目・食い違い・うまくいかなかった理由）は、この場に出す。
 * kind が null の間は選ぶ欄を閉じておき、結果だけを出す。
 */
export function AddItemPhotos({ item, kind, onKind, onClose, onUpdated }: { item: OwnItem; kind: ImageKind | null; onKind: (k: ImageKind) => void; onClose: () => void; onUpdated: (item: OwnItem) => void }) {
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'reading'>('idle')
  const [result, setResult] = useState<AddPhotosResult | null>(null)
  const [conflicts, setConflicts] = useState<PhotoConflict[]>([])
  const [error, setError] = useState('')
  const [blocked, setBlocked] = useState<Restriction | null>(null)
  const [fixing, setFixing] = useState(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const busy = phase !== 'idle'
  const negotiating = item.status === 'negotiating'

  const add = async (files: File[]) => {
    if (!kind || files.length === 0) return
    setError('')
    setBlocked(null)
    setResult(null)
    const room = roomFor(item.images.length)
    if (room === 0) return setError(t.photoTooMany)
    setPhase('uploading')
    try {
      const ids: string[] = []
      for (const file of files.slice(0, room)) ids.push((await uploadImage(kind, await prepareImage(file))).image_id)
      if (!alive.current) return
      setPhase('reading')
      const r = await addItemImages(item.id, ids)
      if (!alive.current) return
      onUpdated(r.item)
      setResult(r)
      setConflicts(r.conflicts)
      onClose()
    } catch (e) {
      if (!alive.current) return
      const code = e instanceof ApiError ? e.code : ''
      const restriction = e instanceof ApiError ? restrictionOf(e.data) : null
      if (restriction?.level === 'block' || code === 'prohibited_item') setBlocked(restriction ?? { level: 'block', code: '', label: '', message: '', ask: '' })
      else if (code === 'negotiating') setError(t.photoNegotiating)
      else if (code === 'too_many_images') setError(t.photoTooMany)
      else if (code === 'item_unavailable') setError(t.photoUnavailable)
      else setError(e instanceof ApiError ? e.message : texts.sell.photoFailed)
    } finally {
      if (alive.current) setPhase('idle')
    }
  }

  /** 食い違った項目を、選んだ値で直す（いまの値を選んだときも「確かめた値」にして、次から聞かれないようにする） */
  const choose = async (c: PhotoConflict, value: string) => {
    const attr = findAttribute(c.key, item.attributes, texts.attributes)
    setError('')
    if (!attr) return setConflicts((list) => list.filter((x) => x !== c))
    setFixing(true)
    try {
      onUpdated(await updateItem(item.id, { attributes: resolveConflict(item.attributes, attr.key, value) }))
      if (alive.current) setConflicts((list) => list.filter((x) => x !== c))
    } catch (e) {
      if (alive.current) setError(errorMessage(e))
    } finally {
      if (alive.current) setFixing(false)
    }
  }

  const kindOfResult = result ? resultKind(result) : null
  const filled = result ? t.photoFilled(result.filled.map(label).join(texts.common.sep)) : null
  if (!kind && !result && conflicts.length === 0 && !error && !blocked) return null

  return (
    <div className={ui.fieldGroup} style={{ gap: 10, marginTop: 12 }}>
      {kind && (
        <div className={ui.cardOutline}>
          <div style={{ fontSize: 14 }}>{t.addPhotoKind}</div>
          <div role="radiogroup" aria-label={t.addPhotoKind} className={ui.choice} style={{ gridAutoFlow: 'row', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            {KINDS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} disabled={busy} onClick={() => onKind(k)}>
                {texts.sell.photoKinds[k]}
              </button>
            ))}
          </div>
          {busy ? (
            <Thinking>{phase === 'uploading' ? t.uploading : t.reading}</Thinking>
          ) : negotiating ? (
            <p className={ui.note}>{t.photoNegotiating}</p>
          ) : (
            <label className={ui.buttonCard} style={{ position: 'relative', cursor: 'pointer' }}>
              {t.pickPhoto}
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label={`${t.pickPhoto}${texts.common.colon}${texts.sell.photoKinds[kind]}`}
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? [])
                  e.target.value = ''
                  void add(files)
                }}
              />
            </label>
          )}
          <button type="button" className={ui.buttonText} disabled={busy} onClick={onClose}>
            {t.cancel}
          </button>
        </div>
      )}

      {blocked && (
        <Alert title={texts.sell.blockedTitle}>
          <span>
            {blocked.label && <b>{blocked.label}</b>}
            {blocked.label && texts.common.colon}
            {blocked.message || texts.sell.blockedFallback}
          </span>
          <Link to="/help/restrictions">{texts.sell.seeRestrictions}</Link>
        </Alert>
      )}
      {error && (
        <p className={ui.error} role="alert">
          {error}
        </p>
      )}

      {kindOfResult && filled && (
        <p className={ui.card} style={{ margin: 0, display: 'block', fontSize: 14, lineHeight: 1.7 }} role="status">
          {kindOfResult === 'filled' ? (
            <>
              <span aria-hidden="true" style={{ color: 'var(--color-accent)', marginRight: 6 }}>
                ✓
              </span>
              <strong>{filled[0]}</strong>
              {filled[1]}
            </>
          ) : kindOfResult === 'nothing' ? (
            t.photoNothing
          ) : (
            t.photoNotAnalyzed
          )}
        </p>
      )}

      {conflicts.map((c) => (
        <div key={`${c.key}-${c.photo}`} className={ui.cardOutline} role="group" aria-label={label(c.key)}>
          <span style={{ fontSize: 14, lineHeight: 1.7 }}>{t.photoConflict(label(c.key), c.photo, c.current)}</span>
          <div className={ui.dialogActions}>
            <button type="button" className={ui.buttonOutline} disabled={fixing} onClick={() => void choose(c, c.current)}>
              {c.current}
            </button>
            <button type="button" className={ui.buttonOutline} disabled={fixing} onClick={() => void choose(c, c.photo)}>
              {c.photo}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
