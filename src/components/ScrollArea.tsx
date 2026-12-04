import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import styles from './ScrollArea.module.css'

/**
 * 本文の領域。ページ全体（document）はスクロールさせず、この箱の中だけを縦にスクロールさせる
 * （iPhone の Safari で、ページをスクロールすると下端のタップがブラウザのバーに取られ、下のタブが効かなくなるため）。
 * 画面を移ったら、スクロール位置を上に戻す。対話とメッセージは、このあとで自分で最後の発言まで下げる。
 */
export function ScrollArea({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [pathname])
  return (
    <div ref={ref} className={`${styles.scroll} ${className}`}>
      {children}
    </div>
  )
}
