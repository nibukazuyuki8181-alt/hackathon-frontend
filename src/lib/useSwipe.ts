import { useRef, type TouchEvent } from 'react'

/** 横にめくったと見なす距離（px）。縦の動きが横の動きの6割を超えたら、スクロールと見なしてめくらない */
const MIN_DX = 60

/** 横に動いた量から、めくった向きを決める（純粋な処理。useSwipe.test.ts） */
export function swipeDirection(dx: number, dy: number): 'left' | 'right' | null {
  if (Math.abs(dx) < MIN_DX || Math.abs(dy) > Math.abs(dx) * 0.6) return null
  return dx < 0 ? 'left' : 'right'
}

/**
 * 画面を指で左右にめくったら onSwipe を呼ぶ（12/7 候補の詳細）。
 * 写真の並びや、写真を大きく見る画面（data-noswipe の中）で始めた動きは、そちらの操作なので数えない。
 */
export function useSwipe(onSwipe: (dir: 'left' | 'right') => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  return {
    onTouchStart: (e: TouchEvent) => {
      const target = e.target as Element | null
      start.current = e.touches.length === 1 && !target?.closest('[data-noswipe]') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    },
    onTouchEnd: (e: TouchEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const t = e.changedTouches[0]
      const dir = swipeDirection(t.clientX - s.x, t.clientY - s.y)
      if (dir) onSwipe(dir)
    },
  }
}
