import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { getAgent, takePrefetchedAgent } from '../api/agent'
import { runJobs } from '../api/negotiations'
import { useResource } from '../lib/useResource'
import { AgentContext } from './AgentContext'

/** 読み直す間隔（5〜8秒の間） */
const POLL_MS = 6000

/**
 * エージェントの状況を1か所で読む。通信は GET /me/agent と POST /jobs/run の2つだけ。
 * 前に読めた中身が残っていれば、まずそれで描く（lib/cache.ts）。
 * live（bot・探す・売る・マイページ・やることリスト・お知らせ・探しものと出品の詳細を開いている間）だけ、数秒ごとに読み直す。ほかの画面では通信しない。
 */
export function AgentProvider({ live, children }: { live: boolean; children: ReactNode }) {
  // 裏の処理（相手探し・交渉）を少し進める。前の回が終わっていなければ重ねない。失敗しても画面には出さない
  const jobsBusy = useRef(false)
  const fetcher = useCallback(async () => {
    if (!jobsBusy.current) {
      jobsBusy.current = true
      void runJobs()
        .catch(() => {})
        .finally(() => {
          jobsBusy.current = false
        })
    }
    return takePrefetchedAgent() ?? getAgent()
  }, [])
  const res = useResource(fetcher, [], { pollMs: POLL_MS, active: live, cacheKey: 'agent' })

  // ほかの画面から戻ってきたら、すぐ読み直す
  const { reload } = res
  const wasLive = useRef(live)
  useEffect(() => {
    if (live && !wasLive.current) void reload()
    wasLive.current = live
  }, [live, reload])

  return <AgentContext.Provider value={res}>{children}</AgentContext.Provider>
}
