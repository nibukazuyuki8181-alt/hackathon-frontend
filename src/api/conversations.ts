/** メッセージ（M4）の API */
import { parseSuggestions } from '../lib/replyAssist'
import { texts } from '../texts'
import { ApiError, request } from './client'
import type { PublicProfile } from './negotiations'

export type ChatMessage = { id: number; mine: boolean; body: string; created_at: string }
/** reviewing: 金額がまとまり確認待ち / ordered: 取引が成立 / closed: まとまらずに終わった（読むだけ） */
export type ConversationStage = 'reviewing' | 'ordered' | 'closed'
export type Conversation = {
  id: number
  negotiation_id: number
  stage: ConversationStage
  role: 'buyer' | 'seller'
  partner_name: string
  /** 相手のアイコン（なければ空。サーバーがまだ返さない間は undefined） */
  partner_avatar_url?: string
  /** まとまった金額（なければ null） */
  price?: number | null
  item: { name: string; image_url: string }
  last: ChatMessage | null
}

export const listConversations = () => request<Conversation[]>('/conversations')
export const getConversation = (id: number) => request<Conversation>(`/conversations/${id}`)
/** メッセージの相手のプロフィール（当事者だけが見られる。メールアドレスや本名は入らない） */
export const getConversationPartner = (id: number) => request<PublicProfile>(`/conversations/${id}/partner`)
export const listMessages = (id: number, after = 0) => request<ChatMessage[]>(`/conversations/${id}/messages?after=${after}`)
export const sendMessage = (id: number, body: string) => request<ChatMessage>(`/conversations/${id}/messages`, { method: 'POST', body: { body } })

/** 返信アシスト。AI が、これまでのやりとりから返信の文案を2〜3個作る（まだ1通もなければ、最初のあいさつ） */
export async function suggestReplies(id: number): Promise<string[]> {
  const suggestions = parseSuggestions(await request<unknown>(`/conversations/${id}/reply-suggestions`, { method: 'POST' }))
  // 文案が1つもない返事は、失敗として扱う
  if (suggestions.length === 0) throw new ApiError(200, 'unknown', texts.messages.assist.none)
  return suggestions
}
