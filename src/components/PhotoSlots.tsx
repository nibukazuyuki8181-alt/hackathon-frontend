import type { ImageKind } from '../api/items'
import { texts } from '../texts/ja'
import { CameraIcon } from './icons'
import styles from './PhotoSlots.module.css'

export type Slot = { kind: ImageKind; previewUrl?: string; uploading?: boolean }

const t = texts.sell

/** 写真の枠（本体・型番ラベル・傷や汚れ・付属品）。タップでカメラか写真を選ぶ */
export function PhotoSlots({
  slots,
  onPick,
  onRemove,
}: {
  slots: Slot[]
  onPick: (kind: ImageKind, file: File) => void
  onRemove: (kind: ImageKind) => void
}) {
  return (
    <div className={styles.slots}>
      {slots.map((s) => {
        const label = t.photoKinds[s.kind]
        if (s.previewUrl)
          return (
            <div key={s.kind} className={`${styles.slot} ${styles.filled}`}>
              <img src={s.previewUrl} alt={label} />
              <span className={styles.caption}>{label}</span>
              {s.uploading ? (
                <span className={styles.busy}>{t.photoUploading}</span>
              ) : (
                <button type="button" className={styles.remove} aria-label={`${label}の${t.photoRemove}`} onClick={() => onRemove(s.kind)}>
                  ×
                </button>
              )}
            </div>
          )
        return (
          <label key={s.kind} className={styles.slot}>
            <CameraIcon size={22} />
            <span>
              {label}
              {s.kind === 'main' && <span className={styles.required}>（{t.photoRequired}）</span>}
            </span>
            <input
              type="file"
              accept="image/*"
              aria-label={label}
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) onPick(s.kind, f)
              }}
            />
          </label>
        )
      })}
    </div>
  )
}
