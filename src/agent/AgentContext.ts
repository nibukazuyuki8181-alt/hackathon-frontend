import { createContext, useContext } from 'react'
import type { AgentSummary } from '../api/agent'
import type { Resource } from '../lib/useResource'

/** エージェントタブの中身（GET /me/agent）。ホームの確認カードと、タブの数字にも同じものを使う */
export const AgentContext = createContext<Resource<AgentSummary> | null>(null)

export function useAgent(): Resource<AgentSummary> {
  const ctx = useContext(AgentContext)
  if (!ctx) throw new Error('useAgent は AgentProvider の中で使う')
  return ctx
}
