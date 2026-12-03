/** 交渉（X3）の API。型は docs/openapi.yaml に合わせる */
import { request } from './client'

export type Side = 'buyer' | 'seller'
export type NegotiationStatus = 'running' | 'agreed' | 'failed' | 'completed' | 'declined' | 'expired' | 'cancelled'

export type NegotiationMessage = {
  side: Side
  mine: boolean
  action: 'offer' | 'counteroffer' | 'ask' | 'answer' | 'accept' | 'reject'
  price: number | null
  message: string
  created_at: string
}

export type Negotiation = {
  id: number
  role: Side
  status: NegotiationStatus
  round: number
  max_rounds: number
  next_turn: Side | null
  agreed_price: number | null
  expires_at: string | null
  item: { id: number; name: string; image_url: string }
  messages: NegotiationMessage[]
}

export const getNegotiation = (id: number) => request<Negotiation>(`/negotiations/${id}`)
export const listMyNegotiations = () => request<Negotiation[]>('/me/negotiations')

/** 画面を開いている間、裏の処理（マッチング・交渉）を少し進める */
export const runJobs = () => request<{ jobs: number }>('/jobs/run', { method: 'POST' })
