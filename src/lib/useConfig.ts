import { useEffect, useState } from 'react'
import { DEFAULT_CONFIG, getConfig, type AppConfig } from '../api/trade'

/** 公開の設定（手数料の率・期限の日数）。読めるまでは既定の値 */
export function useConfig(): AppConfig {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  useEffect(() => {
    let alive = true
    void getConfig().then((c) => alive && setConfig(c))
    return () => {
      alive = false
    }
  }, [])
  return config
}
