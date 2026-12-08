import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client'
import { readCache, writeCache } from './cache'
import { createLatest } from './latest'
import { registerReloader } from './refresh'
import { usePolling } from './usePolling'

export type Resource<T> = {
  /** 最後にうまく読めた中身。まだ一度も読めていなければ null */
  data: T | null
  /** 最初の読み込み中 */
  loading: boolean
  /** 最初の読み込みの失敗（画面いっぱいに出す。やり直すボタンは reload） */
  error: string
  /** 読み直しの失敗（中身は残したまま、画面の中に小さく出す。次に成功したら消える） */
  refreshError: string
  reload: () => Promise<void>
  /** 操作の結果で中身を差し替える */
  setData: (next: T | ((prev: T | null) => T | null)) => void
}

/**
 * 読み込み・エラー・読み直しをまとめる。
 * - 全面のエラーは最初の読み込みだけ。読めたあとの失敗は refreshError に入れ、次に成功したら消す
 * - deps が変わったら（別の ID の画面に移ったら）中身を消して読み直す
 * - pollMs を渡すと、画面を開いている間その間隔で読み直す（active が false の間は止める）
 * - cacheKey を渡すと、前に読めた中身（lib/cache.ts）でまず描き、読み直して差し替える。deps が [] のものだけに使う
 */
export function useResource<T>(
  fetcher: () => Promise<T>,
  deps: readonly unknown[],
  opts: { pollMs?: number; active?: boolean; cacheKey?: string } = {},
): Resource<T> {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string; refreshError: string }>(() => {
    const cached = opts.cacheKey ? readCache<T>(opts.cacheKey) : null
    return { data: cached, loading: cached === null, error: '', refreshError: '' }
  })
  const cacheKey = useRef(opts.cacheKey)
  const saved = useRef(fetcher)
  useEffect(() => {
    saved.current = fetcher
  })
  // 古い読み込みの結果で新しい画面を上書きしないための番号札。
  // 読み直しが重なったとき（定期・引っぱる・操作のあと）、後から始めた読み込みの結果がすでに出ていれば、遅れて着いた古い結果は捨てる
  const latest = useRef(createLatest()).current

  const run = useCallback(async () => {
    const mine = latest.begin()
    try {
      const data = await saved.current()
      if (!latest.accept(mine)) return
      setState({ data, loading: false, error: '', refreshError: '' })
      if (cacheKey.current) writeCache(cacheKey.current, data)
    } catch (e) {
      if (!latest.current(mine)) return
      const message = errorMessage(e)
      setState((s) => (s.data === null ? { ...s, loading: false, error: message } : { ...s, loading: false, refreshError: message }))
    }
  }, [latest])

  // deps が変わったら（別の ID の画面に移ったら）、前の中身を消して読み直す
  const first = useRef(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    latest.invalidate()
    // eslint-disable-next-line react/set-state-in-effect
    if (!first.current) setState({ data: null, loading: true, error: '', refreshError: '' })
    first.current = false
    void run()
    // deps は呼び出す側が決める
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  const reload = useCallback(async () => {
    setState((s) => (s.data === null ? { ...s, loading: true, error: '' } : s))
    await run()
  }, [run])

  // 下に引っぱって読み直すときに、この読み込みもやり直す（中身は残したまま）
  useEffect(() => registerReloader(reload), [reload])

  // 最初の読み込みに失敗していても読み直しは続け、通信が戻ったら自動で表示が直るようにする
  usePolling(run, opts.pollMs ?? 0, !!opts.pollMs && (opts.active ?? true) && !state.loading)

  const setData = useCallback((next: T | ((prev: T | null) => T | null)) => {
    // 操作の結果で差し替えたら、その前に始めた読み込みの結果（操作の前の中身）では上書きしない
    latest.invalidate()
    setState((s) => ({ ...s, data: typeof next === 'function' ? (next as (prev: T | null) => T | null)(s.data) : next }))
  }, [latest])

  return { ...state, reload, setData }
}

/** 押した操作（保存・購入など）の進行中とエラーをまとめる */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  /** fn を実行する。成功なら true。失敗したら error に文を入れて false（onError が true を返したら文は入れない） */
  const run = useCallback(async (fn: () => Promise<unknown>, onError?: (e: unknown) => boolean | void) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      return true
    } catch (e) {
      if (alive.current && !onError?.(e)) setError(errorMessage(e))
      return false
    } finally {
      if (alive.current) setBusy(false)
    }
  }, [])
  return { busy, error, setError, run }
}
