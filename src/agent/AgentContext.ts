import { createContext, useContext } from 'react'
import type { AgentSummary } from '../api/agent'
import type { Resource } from '../lib/useResource'

/** エージェントの状況（GET /me/agent）。探す・売るタブのやること・取引中と、右上のやること・お知らせの数に使う */
export const AgentContext = createContext<Resource<AgentSummary> | null>(null)

export function useAgent(): Resource<AgentSummary> {
  const ctx = useContext(AgentContext)
  if (!ctx) throw new Error('useAgent は AgentProvider の中で使う')
  return ctx
}
