/** メッセージ（M4）の API */
import { parseSuggestions } from '../lib/replyAssist'
import { texts } from '../texts'
import { ApiError, request } from './client'

export type ChatMessage = { id: number; mine: boolean; body: string; created_at: string }
/** reviewing: 金額がまとまり確認待ち / ordered: 取引が成立 / closed: まとまらずに終わった（読むだけ） */
export type ConversationStage = 'reviewing' | 'ordered' | 'closed'
export type Conversation = {
  id: number
  negotiation_id: number
  stage: ConversationStage
  role: 'buyer' | 'seller'
  partner_name: string
  item: { name: string; image_url: string }
  last: ChatMessage | null
}

export const listConversations = () => request<Conversation[]>('/conversations')
export const getConversation = (id: number) => request<Conversation>(`/conversations/${id}`)
export const listMessages = (id: number, after = 0) => request<ChatMessage[]>(`/conversations/${id}/messages?after=${after}`)
export const sendMessage = (id: number, body: string) => request<ChatMessage>(`/conversations/${id}/messages`, { method: 'POST', body: { body } })

/** 返信アシスト。AI が、これまでのやりとりから返信の文案を2〜3個作る（まだ1通もなければ、最初のあいさつ） */
export async function suggestReplies(id: number): Promise<string[]> {
  const suggestions = parseSuggestions(await request<unknown>(`/conversations/${id}/reply-suggestions`, { method: 'POST' }))
  // 文案が1つもない返事は、失敗として扱う
  if (suggestions.length === 0) throw new ApiError(200, 'unknown', texts.messages.assist.none)
  return suggestions
}
