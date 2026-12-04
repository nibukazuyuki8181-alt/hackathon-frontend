import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react'
import { ApiError, errorMessage } from '../api/client'
import { analyzeItem, uploadImage, type ImageKind } from '../api/items'
import { texts } from '../texts'
import { prepareImage } from './image'
import type { SellAction } from './sellFlow'

export type Photo = { localId: string; kind: ImageKind; previewUrl: string; uploading: boolean; imageId?: string }

/** 1つの商品に付けられる写真の上限（バックエンドと同じ） */
export const MAX_PHOTOS = 20
const KINDS: ImageKind[] = ['main', 'label', 'damage', 'accessory']

/** 種類の順（本体→型番ラベル→傷や汚れ→付属品）、同じ種類の中は追加した順 */
export const imageIdsOf = (photos: Photo[]) => KINDS.flatMap((k) => photos.filter((p) => p.kind === k && p.imageId).map((p) => p.imageId as string))

/**
 * 出品の写真（選ぶ・縮める・送る・外す）と、写真の読み取りをまとめる。
 * 読み取りの結果は出品の手順（lib/sellFlow.ts）に dispatch で渡す。
 * - 写真を足す・外すたびに読み取り直す（まとめて選んだときは、全部送り終えてから1回）
 * - 最後の1枚を外したら、進行中の読み取りを止め、読み取った内容も消す（手順の側）
 * - 画面に出すための URL（createObjectURL）は、外したとき・画面を閉じたときに解放する
 */
export function useListingDraft(dispatch: Dispatch<SellAction>) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [photoError, setPhotoError] = useState('')
  const photosRef = useRef<Photo[]>([])
  const abort = useRef<AbortController | null>(null)
  const alive = useRef(true)

  const update = useCallback((fn: (prev: Photo[]) => Photo[]) => {
    photosRef.current = fn(photosRef.current)
    if (alive.current) setPhotos(photosRef.current)
  }, [])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      abort.current?.abort()
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    }
  }, [])

  /** 今ある写真と説明で読み取る。写真がなければ何もしない */
  const analyze = useCallback(
    (description: string) => {
      const ids = imageIdsOf(photosRef.current)
      abort.current?.abort()
      if (ids.length === 0) return
      const ctrl = new AbortController()
      abort.current = ctrl
      dispatch({ type: 'readStarted' })
      analyzeItem(ids, description, ctrl.signal).then(
        (result) => {
          if (!ctrl.signal.aborted) dispatch({ type: 'readDone', result })
        },
        (e: unknown) => {
          if (!ctrl.signal.aborted) dispatch({ type: 'readFailed', message: errorMessage(e) })
        },
      )
    },
    [dispatch],
  )

  const pick = useCallback(
    async (kind: ImageKind, files: File[], description: string) => {
      setPhotoError('')
      const room = MAX_PHOTOS - photosRef.current.length
      if (files.length > room) setPhotoError(texts.sell.photoLimit)
      const results = await Promise.all(
        files.slice(0, Math.max(0, room)).map(async (file) => {
          const localId = crypto.randomUUID()
          let previewUrl = ''
          try {
            const blob = await prepareImage(file)
            previewUrl = URL.createObjectURL(blob)
            update((p) => [...p, { localId, kind, previewUrl, uploading: true }])
            const res = await uploadImage(kind, blob)
            // 送っている間に外されていたら、何もしない
            if (!photosRef.current.some((x) => x.localId === localId)) return false
            update((p) => p.map((x) => (x.localId === localId ? { ...x, imageId: res.image_id, uploading: false } : x)))
            return true
          } catch (e) {
            if (previewUrl) URL.revokeObjectURL(previewUrl)
            update((p) => p.filter((x) => x.localId !== localId))
            if (alive.current) setPhotoError(e instanceof ApiError ? e.message : texts.sell.photoFailed)
            return false
          }
        }),
      )
      if (!alive.current) return
      dispatch({ type: 'photosChanged', count: photosRef.current.length })
      if (results.some(Boolean)) analyze(description)
    },
    [analyze, dispatch, update],
  )

  const remove = useCallback(
    (localId: string, description: string) => {
      const target = photosRef.current.find((p) => p.localId === localId)
      if (target) URL.revokeObjectURL(target.previewUrl)
      update((p) => p.filter((x) => x.localId !== localId))
      dispatch({ type: 'photosChanged', count: photosRef.current.length })
      if (photosRef.current.length === 0) abort.current?.abort()
      else analyze(description)
    },
    [analyze, dispatch, update],
  )

  /** 写真をすべて外して、最初からやり直す */
  const clear = useCallback(() => {
    abort.current?.abort()
    photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    update(() => [])
    setPhotoError('')
    dispatch({ type: 'photosChanged', count: 0 })
  }, [dispatch, update])

  return {
    photos,
    photoError,
    pick,
    remove,
    clear,
    analyze,
    uploading: photos.some((p) => p.uploading),
    hasMainPhoto: photos.some((p) => p.kind === 'main' && p.imageId),
    imageIds: imageIdsOf(photos),
  }
}
