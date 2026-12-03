/** メッセージ（M4）の API */
import { request } from './client'

export type ChatMessage = { id: number; mine: boolean; body: string; created_at: string }
export type Conversation = {
  id: number
  role: 'buyer' | 'seller'
  partner_name: string
  item: { name: string; image_url: string }
  last: ChatMessage | null
}

export const listConversations = () => request<Conversation[]>('/conversations')
export const getConversation = (id: number) => request<Conversation>(`/conversations/${id}`)
export const listMessages = (id: number, after = 0) => request<ChatMessage[]>(`/conversations/${id}/messages?after=${after}`)
export const sendMessage = (id: number, body: string) => request<ChatMessage>(`/conversations/${id}/messages`, { method: 'POST', body: { body } })
