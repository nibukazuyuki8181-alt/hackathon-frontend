/** ホームの「足あと」と特集の API */
import { request } from './client'

export type StreetKind = 'item_listed' | 'intent_listed' | 'met' | 'agreed' | 'completed' | 'failed'
/** 足あとの1行。分類の名前だけ（だれの取引か・商品名・金額は来ない） */
export type StreetEvent = { kind: StreetKind; category: string; at: string }

export type FeatureCategory = { category_id: number; label: string; path: string; demand: number }
export type Feature = {
  id: string
  no: number
  title: string
  sub: string
  lead: string
  icon: string
  /** 特集全体で探している人 */
  demand: number
  categories: FeatureCategory[]
}

export const getStreet = (limit = 30) => request<StreetEvent[]>(`/street?limit=${limit}`)
export const getFeatures = () => request<{ season: string; features: Feature[] }>('/features')
