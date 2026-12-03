import { useEffect, useState } from 'react'
import { listConversations, type Conversation } from '../api/conversations'

/** 交渉に結び付いたメッセージの会話（金額がまとまると作られる）。negotiationId が undefined の間は探さない */
export function useConversationFor(negotiationId: number | undefined): Conversation | null {
  const [conv, setConv] = useState<Conversation | null>(null)
  useEffect(() => {
    if (!negotiationId) return
    let alive = true
    listConversations().then(
      (list) => alive && setConv(list.find((c) => c.negotiation_id === negotiationId) ?? null),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [negotiationId])
  return negotiationId ? conv : null
}
