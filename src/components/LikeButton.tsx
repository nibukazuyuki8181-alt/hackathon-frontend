import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useLike } from '../lib/likes'
import { texts } from '../texts'
import { Agent } from './agent/Agent'
import styles from './LikeButton.module.css'

const t = texts.like

/**
 * 写真の右上に重ねる、いいねのボタン（12/7 案）。白い線のハート → 押すと赤く塗ったハート。
 * 押しても画面は移らない（写真の四角はリンクなので、伝わらないようにする）。押せる範囲は 44px 四方（見た目の丸は 30px）。
 * いいねを付けたときだけ、ハートのすぐ上にキャラクターが「いいね！」と1秒ほど出る（外したときは出さない）。
 * いいねは自分にだけ見える（出品者には見えない。数も出さない）。
 * 置く場所は、親（position: relative）の右上から inset px（見た目の丸の位置）。
 * 吹き出しは、ふつうはハートの上。上に余白のない所（商品の詳細の写真は、すぐ上が見出しの帯）では popup="below" でハートの下に出す。
 */
export function LikeButton({ itemId, liked: server, inset = 6, popup = 'above' }: { itemId: number; liked: boolean; inset?: number; popup?: 'above' | 'below' }) {
  const [liked, toggle] = useLike(itemId, server)
  // 吹き出しを出し直すたびに数を変えて、続けて押しても動きを最初から見せる
  const [pop, setPop] = useState(0)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!liked) {
      setPop((n) => n + 1)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setPop(0), 1100)
    } else {
      window.clearTimeout(timer.current)
      setPop(0)
    }
    void toggle()
  }

  return (
    <span className={styles.wrap} style={{ top: inset, right: inset }} data-noswipe="">
      <button type="button" className={styles.button} aria-pressed={liked} aria-label={liked ? t.remove : t.add} onClick={onClick}>
        <span className={styles.circle} data-liked={liked || undefined}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z" />
          </svg>
        </span>
      </button>
      {pop > 0 && (
        <span key={pop} className={styles.pop} data-side={popup} aria-hidden="true">
          <span className={styles.face}>
            <Agent size={20} variant="solid" />
          </span>
          {t.popup}
        </span>
      )}
    </span>
  )
}
