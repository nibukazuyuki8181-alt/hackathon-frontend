import { useEffect, useRef } from 'react'

/**
 * 画面を開いている間、interval ごとに fn を呼ぶ（タブが隠れているときは止める）。
 * active が false の間は呼ばない。
 */
export function usePolling(fn: () => Promise<unknown> | void, interval: number, active = true) {
  const saved = useRef(fn)
  useEffect(() => {
    saved.current = fn
  }, [fn])
  useEffect(() => {
    if (!active) return
    let stopped = false
    let timer: number | undefined
    const tick = async () => {
      if (stopped) return
      if (document.visibilityState === 'visible') {
        try {
          await saved.current()
        } catch {
          // 一時的な失敗は次の回に任せる
        }
      }
      if (!stopped) timer = window.setTimeout(tick, interval)
    }
    timer = window.setTimeout(tick, interval)
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [interval, active])
}
