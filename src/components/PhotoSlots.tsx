import type { ImageKind } from '../api/items'
import { texts } from '../texts'
import { CameraIcon } from './icons'
import styles from './PhotoSlots.module.css'

export type PhotoTile = { localId: string; kind: ImageKind; previewUrl: string; uploading: boolean }

const t = texts.sell
const KINDS: ImageKind[] = ['main', 'label', 'damage', 'accessory']

/** 写真の欄。本体・型番ラベル・傷や汚れ・付属品ごとに、何枚でも足せる（合計の上限は max） */
export function PhotoSlots({
  photos,
  max,
  onPick,
  onRemove,
}: {
  photos: PhotoTile[]
  max: number
  onPick: (kind: ImageKind, files: File[]) => void
  onRemove: (localId: string) => void
}) {
  const full = photos.length >= max
  return (
    <div className={styles.kinds}>
      {KINDS.map((kind) => {
        const label = t.photoKinds[kind]
        const mine = photos.filter((p) => p.kind === kind)
        return (
          <div key={kind}>
            <div className={styles.kindLabel}>
              {label}
              {kind === 'main' && <span className={styles.required}>{t.photoRequired}</span>}
            </div>
            <div className={styles.row}>
              {mine.map((p) => (
                <div key={p.localId} className={styles.tile}>
                  <img src={p.previewUrl} alt={label} />
                  {p.uploading ? (
                    <span className={styles.busy}>{t.photoUploading}</span>
                  ) : (
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={texts.common.removeOf(label, t.photoRemove)}
                      onClick={() => onRemove(p.localId)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              {!full && (
                <label className={styles.add}>
                  <CameraIcon size={20} />
                  {t.photoAdd}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    aria-label={`${label}${t.photoAdd}`}
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? [])
                      e.target.value = ''
                      if (files.length) onPick(kind, files)
                    }}
                  />
                </label>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
