/** 取引の画面・住所・支払い方法の API */
import { request } from './client'
import type { PublicProfile, Side } from './negotiations'

export type ShipStage = 'awaiting' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled'
export type ShippingMethod = 'undecided' | 'yupacket' | 'nekopos' | 'compact' | 'takkyubin' | 'letterpack' | 'teikei'
export type ShippingPayer = 'seller' | 'buyer'

export type Address = {
  recipient_name: string
  postal_code: string
  prefecture: string
  city: string
  street: string
  building: string
  phone: string
}

export type CancelReasonCode = 'not_shipped' | 'not_as_described' | 'mistake' | 'other'

export type Trade = {
  id: number
  role: Side
  stage: ShipStage
  price: number
  /** 出品者だけ */
  fee: number | null
  profit: number | null
  fee_percent: number
  shipping_method: ShippingMethod
  shipping_payer: ShippingPayer
  /** 購入者だけ */
  payment_label: string
  ship_to: Address | null
  ordered_at: string
  item_id: number
  negotiation_id: number
  conversation_id: number
  item: { id: number; name: string; image_url: string }
  /** 取引した商品の写真（全枚数）・説明・状態・項目（12/7）。古いサーバーや、商品が消されたときは null */
  item_detail?: { images: { kind: string; url: string }[]; description: string; condition: string; attributes: { key: string; value: string | null }[] } | null
  partner: PublicProfile
  partner_is_demo: boolean
  /** 支払いの状態（決済はモック）。取り消しが成立すると refunded */
  /** 代金の預かりの状態。held: 運営が預かり中 / released: 出品者の売上 / refunded: 購入者に返金 */
  payout_status?: 'held' | 'released' | 'refunded'
  /** 発送の期限（購入の確定から7日）。過ぎると、購入者の取り消しは相手の同意なしで成立する */
  ship_deadline?: string | null
  cancel_reason_code?: CancelReasonCode | ''
  /** 自分が付けた評価（まだなら null） */
  my_rating?: { stars: number; comment: string } | null
  /** この取引で相手が自分に付けた評価。公開前（お互いが評価し終える前・受け取りから14日たつ前）や未評価なら null */
  partner_rating?: { stars: number; comment: string } | null
  /** 評価できる（取引が終わっていて、まだ自分が評価していない） */
  can_rate?: boolean
  payment_status?: 'paid' | 'refunded'
  paid_at?: string | null
  refunded_at?: string | null
  timeline: Record<'ordered' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered', string | null>
  cancel: { requested_by: Side | ''; mine: boolean; reason: string; requested_at: string | null; cancelled_at: string | null } | null
}

export const getTrade = (id: number) => request<Trade>(`/orders/${id}`)
export const receiveOrder = (id: number) => request<void>(`/orders/${id}/receive`, { method: 'POST' })
export const requestCancel = (id: number, reasonCode: CancelReasonCode, reason: string) =>
  request<void>(`/orders/${id}/cancel-request`, { method: 'POST', body: { reason_code: reasonCode, reason } })
export const respondCancel = (id: number, approve: boolean) => request<void>(`/orders/${id}/cancel-respond`, { method: 'POST', body: { approve } })

/** 取引の相手を評価する（取引が終わったあと、1人1回） */
export const rateOrder = (id: number, stars: number, comment: string) => request<void>(`/orders/${id}/rating`, { method: 'POST', body: { stars, comment } })

export const getAddress = () => request<{ address: Address | null }>('/me/address')
export const putAddress = (a: Address) => request<{ address: Address }>('/me/address', { method: 'PUT', body: a })

export type PaymentMethod = 'card' | 'convenience' | 'bank' | 'carrier'
export const getPayment = () => request<{ method: PaymentMethod | ''; label: string }>('/me/payment')
export const putPayment = (method: PaymentMethod, brand = '', last4 = '') =>
  request<{ method: PaymentMethod; label: string }>('/me/payment', { method: 'PUT', body: { method, brand, last4 } })

/** 問題の報告（運営が確認する記録として残る）。block を付けると、その相手とは今後取引しない */
export type ReportTarget = 'order' | 'negotiation' | 'conversation'
export type ReportReasonCode = 'not_shipped' | 'not_as_described' | 'suspicious' | 'abusive' | 'other'
export const sendReport = (body: { target_type: ReportTarget; target_id: number; reason_code: ReportReasonCode; note: string; block: boolean }) =>
  request<void>('/reports', { method: 'POST', body })

/** 公開の設定（手数料の率や期限の日数。ログインなしで読める） */
export type AppConfig = {
  fee_percent: number
  ship_deadline_days: number
  auto_complete_days: number
  confirm_deadline_days: number
  min_price: number
  max_price: number
}
/** 読めなかったときに使う値（バックエンドの既定と同じ） */
export const DEFAULT_CONFIG: AppConfig = { fee_percent: 5, ship_deadline_days: 7, auto_complete_days: 9, confirm_deadline_days: 3, min_price: 300, max_price: 9999999 }
let configCache: Promise<AppConfig> | null = null
/** 設定は変わらないので、1回読んだら使い回す。読めなければ既定の値 */
export function getConfig(): Promise<AppConfig> {
  configCache ??= request<Partial<AppConfig> | undefined>('/config').then(
    (c) => ({ ...DEFAULT_CONFIG, ...c }),
    () => {
      configCache = null
      return DEFAULT_CONFIG
    },
  )
  return configCache
}
