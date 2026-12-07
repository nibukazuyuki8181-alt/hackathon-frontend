import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { refreshAll } from '../lib/refresh'
import { texts } from '../texts'
import styles from './ScrollArea.module.css'
import ui from './ui.module.css'

/** 引っぱった距離がこれを超えて離すと、読み直す（指の動きの半分だけ動かすので、指では 2 倍） */
const TRIGGER = 64
const MAX_PULL = 96

/**
 * 本文の領域。ページ全体（document）はスクロールさせず、この箱の中だけを縦にスクロールさせる
 * （iPhone の Safari で、ページをスクロールすると下端のタップがブラウザのバーに取られ、下のタブが効かなくなるため）。
 * 画面を移ったら、スクロール位置を上に戻す。対話とメッセージは、このあとで自分で最後の発言まで下げる。
 *
 * pullToRefresh: いちばん上で下に引っぱって離すと、画面の中身を読み直す（12/7。ページは読み込み直さない）。
 * ページ全体はスクロールしないので、ブラウザの「引っぱって再読み込み」が効かない。その代わりをこの箱で行う。
 */
export function ScrollArea({ children, className = '', pullToRefresh = false }: { children: ReactNode; className?: string; pullToRefresh?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const el = ref.current
    if (!el || !pullToRefresh) return
    let startY: number | null = null
    let dist = 0
    const onStart = (e: TouchEvent) => {
      // いちばん上にいるときだけ。指が2本なら（拡大など）引っぱりにしない
      startY = el.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null
      dist = 0
    }
    const onMove = (e: TouchEvent) => {
      if (startY == null) return
      const dy = e.touches[0].clientY - startY
      if (dy <= 0 || el.scrollTop > 0) {
        dist = 0
        setPull(0)
        return
      }
      dist = Math.min(MAX_PULL, dy / 2)
      setPull(dist)
    }
    const onEnd = () => {
      if (startY == null) return
      startY = null
      if (dist >= TRIGGER) {
        // ページは読み込み直さず、開いている画面の中身だけを読み直す（速い。12/7）。輪は、読み直しが終わるまで（最低0.5秒）回す
        setRefreshing(true)
        setPull(TRIGGER)
        dist = 0
        void Promise.all([refreshAll(), new Promise((r) => setTimeout(r, 500))]).finally(() => {
          setRefreshing(false)
          setPull(0)
        })
        return
      }
      dist = 0
      setPull(0)
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: true })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onEnd)
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
    }
  }, [pullToRefresh])

  const ready = pull >= TRIGGER
  const c = texts.common
  return (
    <div ref={ref} className={`${styles.scroll} ${className}`}>
      {pullToRefresh && (pull > 0 || refreshing) && (
        <div className={styles.pull} style={{ height: pull }} role="status" aria-live="polite">
          <span className={styles.spinner} data-ready={ready || undefined} data-spin={refreshing || undefined} style={{ transform: refreshing ? undefined : `rotate(${pull * 4}deg)` }} aria-hidden="true" />
          <span className={ui.visuallyHidden}>{refreshing ? c.refreshing : ready ? c.releaseToRefresh : c.pullToRefresh}</span>
        </div>
      )}
      {children}
    </div>
  )
}
