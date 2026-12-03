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
  partner: PublicProfile
  partner_is_demo: boolean
  my_stars: number | null
  timeline: Record<'ordered' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered', string | null>
  cancel: { requested_by: Side | ''; mine: boolean; reason: string; requested_at: string | null; cancelled_at: string | null } | null
}

export const getTrade = (id: number) => request<Trade>(`/orders/${id}`)
export const receiveOrder = (id: number) => request<void>(`/orders/${id}/receive`, { method: 'POST' })
export const requestCancel = (id: number, reason: string) => request<void>(`/orders/${id}/cancel-request`, { method: 'POST', body: { reason } })
export const respondCancel = (id: number, approve: boolean) => request<void>(`/orders/${id}/cancel-respond`, { method: 'POST', body: { approve } })

export const getAddress = () => request<{ address: Address | null }>('/me/address')
export const putAddress = (a: Address) => request<{ address: Address }>('/me/address', { method: 'PUT', body: a })

export type PaymentMethod = 'card' | 'convenience' | 'bank' | 'carrier'
export const getPayment = () => request<{ method: PaymentMethod | ''; label: string }>('/me/payment')
export const putPayment = (method: PaymentMethod, brand = '', last4 = '') =>
  request<{ method: PaymentMethod; label: string }>('/me/payment', { method: 'PUT', body: { method, brand, last4 } })
