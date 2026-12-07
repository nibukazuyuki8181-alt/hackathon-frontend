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
  /** 出品者が、まだ売れていない交渉を見ている（金額・経過・期限・review は入らない）。古いサーバーは返さない */
  hidden?: boolean
  /** 購入者が見るときだけ入る、自分の探しもの（候補の一覧へ戻るのに使う）。出品者・古いサーバーは null / なし */
  intent_id?: number | null
  /**
   * 取り消された（cancelled）交渉の、終わった理由。購入者が見るときだけ入る。
   * sold_out: ほかの人が先に買った / bought_other: 同じ探しものでほかの商品を買った / changed: 出品か探しものの内容が変わった・止めた・削除した
   */
  end_reason?: 'sold_out' | 'bought_other' | 'changed' | (string & {}) | null
}

export type PublicProfile = {
  display_name: string
  bio: string
  avatar_url: string
  /** 受けた評価（公開されたものだけ）の平均（小数1桁。0件なら null）と件数 */
  rating_avg?: number | null
  rating_count?: number
  /** 公開された評価の新しい順5件。評価した人の名前は入らない */
  recent_ratings?: ReceivedRating[] | null
}

/** もらった評価。role は、評価された人のその取引での立場。item_name は自分の一覧（GET /me/ratings）にだけ入る */
export type ReceivedRating = { stars: number; comment: string; role?: Side; item_name?: string; rater_name?: string; created_at?: string }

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
  /** 下調べでまとめた製品・作品の公開情報（「・」の箇条書き）。特定できなければ空。古いサーバーは返さない */
  knowledge?: string
  /** 商品の説明（サーバーが返すときだけ） */
  description?: string
  /** 自分がこの商品にいいねを付けているか（購入者が見るときだけ入る。出品者・古いサーバーはなし。12/7） */
  liked?: boolean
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
