import { useEffect, useState, type ReactNode } from 'react'
import { texts } from '../texts'
import styles from './PhotoGallery.module.css'

const t = texts.gallery

/**
 * 商品の写真。1枚目を大きく、残りを小さく並べる。押すと大きく表示し、前後に送れる。
 * heroOverlay は、大きな写真の上に重ねるもの（いいねのボタンなど。写真のボタンの外に置くので、押しても写真は開かない）。
 */
export function PhotoGallery({ images, trailing, heroOverlay }: { images: { url: string; kind?: string }[]; trailing?: ReactNode; heroOverlay?: ReactNode }) {
  const [open, setOpen] = useState<number | null>(null)
  const count = images.length

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % count))
      if (e.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + count) % count))
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, count])

  if (count === 0) return trailing ? <div className={styles.strip}>{trailing}</div> : null
  return (
    <>
      <div className={styles.heroBox}>
        <button type="button" className={styles.hero} aria-label={t.open(1, count)} onClick={() => setOpen(0)}>
          <img src={images[0].url} alt="" />
          {count > 1 && <span className={styles.count}>1 / {count}</span>}
        </button>
        {heroOverlay}
      </div>
      {(count > 1 || trailing) && (
        <div className={styles.strip} data-noswipe="">
          {images.map((img, i) => (
            <button key={img.url} type="button" className={styles.thumb} aria-label={t.open(i + 1, count)} onClick={() => setOpen(i)}>
              <img src={img.url} alt="" />
            </button>
          ))}
          {trailing}
        </div>
      )}
      {open !== null && (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={t.title} data-noswipe="">
          <div className={styles.bar}>
            <span className={styles.counter}>
              {open + 1} / {count}
            </span>
            <button type="button" className={styles.close} aria-label={t.close} onClick={() => setOpen(null)}>
              ×
            </button>
          </div>
          <div className={styles.stage} onClick={() => setOpen(null)}>
            <img src={images[open].url} alt={t.photo(open + 1)} onClick={(e) => e.stopPropagation()} />
          </div>
          {count > 1 && (
            <div className={styles.nav}>
              <button type="button" aria-label={t.prev} onClick={() => setOpen((open - 1 + count) % count)}>
                ‹
              </button>
              <button type="button" aria-label={t.next} onClick={() => setOpen((open + 1) % count)}>
                ›
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
