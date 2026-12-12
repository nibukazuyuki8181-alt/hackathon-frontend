/** 探しもの（X1）の API。型は docs/openapi.yaml に合わせる */
import { request } from './client'
import type { Condition, NegotiationStyle, Restriction } from './items'

export type CriterionOp = 'eq' | 'gte' | 'lte' | 'contains'
/** key が 'custom' のときは、カテゴリの項目にない自由項目。label が項目名 */
export type Criterion = { key: string; label?: string; op: CriterionOp; value: string }

export type IntentConditions = {
  category_id: number
  required: Criterion[]
  preferred: Criterion[]
  desired_condition: Condition
  summary: string
}

export type IntentStatus = 'active' | 'negotiating' | 'paused' | 'fulfilled'

/**
 * 探しものに並んでいる候補（3件まで）。金額がまとまったもの（matched）→ 相談中（negotiating）の順。
 * 相談中の候補は、商品名・金額・写真・期限が null（商品は、金額がまとまるまで見せない）
 */
export type IntentCandidate = {
  negotiation_id: number
  status: 'matched' | 'negotiating' | (string & {})
  item_name: string | null
  agreed_price: number | null
  image_url: string | null
  /** 購入の期限はなくなった（12/7。いまのサーバーはいつも null）。画面には出さない */
  expires_at: string | null
  /** 商品の ID（いいねに使う。12/7）。古いサーバーは返さない */
  item_id?: number
  /** 自分がこの商品にいいねを付けているか（本人だけに見える。12/7）。古いサーバーは返さない */
  liked?: boolean
}

export type OwnIntent = {
  id: number
  original_text: string
  conditions: IntentConditions
  max_price: number
  negotiation_style: NegotiationStyle
  status: IntentStatus
  negotiation_id: number | null
  /** 金額がまとまった相手とのメッセージ。なければ null（古いサーバーは返さない） */
  conversation_id?: number | null
  /** 金額がまとまっている候補・相談中の候補の件数（古いサーバーは返さない） */
  matched_count?: number
  negotiating_count?: number
  candidates?: IntentCandidate[] | null
  created_at?: string
}

export const parseIntent = (text: string) =>
  request<{ conditions: IntentConditions; budget_hint: number | null; restriction?: Restriction; issue?: { code: string; message: string } | null }>('/intents/parse', { method: 'POST', body: { text } })

export const createIntent = (body: {
  text: string
  conditions: IntentConditions
  max_price: number
  negotiation_style?: NegotiationStyle
}) => request<OwnIntent>('/intents', { method: 'POST', body })

export const listMyIntents = () => request<OwnIntent[]>('/me/intents')
export const getIntent = (id: number) => request<OwnIntent>(`/intents/${id}`)
export const updateIntent = (
  id: number,
  body: Partial<{ text: string; conditions: IntentConditions; max_price: number; negotiation_style: NegotiationStyle; paused: boolean }>,
) => request<OwnIntent>(`/intents/${id}`, { method: 'PATCH', body })
export const deleteIntent = (id: number) => request<void>(`/intents/${id}`, { method: 'DELETE' })
