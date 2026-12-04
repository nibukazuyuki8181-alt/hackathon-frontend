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
}

export type NegotiationReview = {
  my_approved: boolean
  partner_approved: boolean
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
}

export const getNegotiation = (id: number) => request<Negotiation>(`/negotiations/${id}`)

/** 画面を開いている間、裏の処理（マッチング・交渉）を少し進める */
export const runJobs = () => request<{ jobs: number }>('/jobs/run', { method: 'POST' })

/**
 * 購入する（購入者だけ）。見ていた金額を送り、変わっていたら 409 price_changed が返る。
 * 成功すると支払い済みの取引ができる。
 */
export const approveNegotiation = (id: number, expectedPrice: number) =>
  request<{ order_id: number }>(`/negotiations/${id}/approve`, { method: 'POST', body: { expected_price: expectedPrice } })
/** 見送る（購入者だけ） */
export const declineNegotiation = (id: number) => request<void>(`/negotiations/${id}/decline`, { method: 'POST' })
export const listMyOrders = () => request<Order[]>('/me/orders')
export const shipOrder = (id: number) => request<void>(`/orders/${id}/ship`, { method: 'POST' })

/** 交渉し直す（購入者だけ。1回まで） */
export const redoNegotiation = (id: number, body: { target_price?: number; note?: string }) =>
  request<void>(`/negotiations/${id}/redo`, { method: 'POST', body })
