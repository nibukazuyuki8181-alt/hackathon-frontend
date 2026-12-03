/** 交渉（X3）の API。型は docs/openapi.yaml に合わせる */
import { request } from './client'
import type { Attribute, Condition } from './items'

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
  /** 商品の写真（詳細を取ったときだけ入る） */
  images?: { kind: string; url: string }[]
  messages: NegotiationMessage[]
  /** まとまったあと（agreed / completed）だけ入る */
  review?: NegotiationReview
  /** 見ている人がまだ「交渉し直す」を使えるか */
  redo_available: boolean
}

export type PublicProfile = {
  display_name: string
  bio: string
  avatar_url: string
  completed_trades: number
  /** 受けた評価の平均（小数第1位）と数 */
  rating_avg: number
  rating_count: number
}

export type NegotiationReview = {
  my_approved: boolean
  partner_approved: boolean
  /** まとまったあと、出品者が金額を変えた */
  price_changed: boolean
  unconfirmed: string[]
  partner: PublicProfile
  condition: Condition
  attributes: Attribute[]
  images: { kind: string; url: string }[]
  shipping_method: string
  shipping_payer: string
}

export type Order = {
  id: number
  role: Side
  status: 'awaiting_shipment' | 'shipped' | 'delivered' | 'cancelled'
  /** 配送の状況 */
  stage: 'awaiting' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled'
  price: number
  created_at: string
  shipped_at: string | null
  negotiation_id: number
  conversation_id: number
  item: { id: number; name: string; image_url: string }
  partner: PublicProfile
  /** 自分が相手に付けた評価（まだなら null） */
  my_stars: number | null
}

export const getNegotiation = (id: number) => request<Negotiation>(`/negotiations/${id}`)
export const listMyNegotiations = () => request<Negotiation[]>('/me/negotiations')

/** 画面を開いている間、裏の処理（マッチング・交渉）を少し進める */
export const runJobs = () => request<{ jobs: number }>('/jobs/run', { method: 'POST' })

export const approveNegotiation = (id: number) =>
  request<{ completed: boolean; order_id: number }>(`/negotiations/${id}/approve`, { method: 'POST' })
export const declineNegotiation = (id: number) => request<void>(`/negotiations/${id}/decline`, { method: 'POST' })
/** まとまった金額を出品者が変える */
export const changeAgreedPrice = (id: number, price: number) => request<void>(`/negotiations/${id}/price`, { method: 'POST', body: { price } })
export const listMyOrders = () => request<Order[]>('/me/orders')
export const shipOrder = (id: number) => request<void>(`/orders/${id}/ship`, { method: 'POST' })
export const rateOrder = (id: number, stars: number, comment: string) =>
  request<void>(`/orders/${id}/rating`, { method: 'POST', body: { stars, comment } })

export const redoNegotiation = (id: number, body: { target_price?: number; note?: string }) =>
  request<void>(`/negotiations/${id}/redo`, { method: 'POST', body })
