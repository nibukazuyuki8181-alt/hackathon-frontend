/** 出品（M2）と読み取り（M5）の API。型は docs/openapi.yaml に合わせる */
import { request } from './client'
import type { ShippingMethod, ShippingPayer } from './trade'

export type ImageKind = 'main' | 'label' | 'damage' | 'accessory'
export type Condition = 'new' | 'like_new' | 'good' | 'fair' | 'poor' | 'bad'
export type VerificationStatus = 'unknown' | 'inferred' | 'observed' | 'user_confirmed'
export type AttributeSource = 'photo' | 'description' | 'user'
export type NegotiationStyle = 'quick' | 'balanced' | 'firm'
export type ItemStatus = 'active' | 'negotiating' | 'sold'

export type Attribute = {
  key: string
  value: string | null
  verification_status: VerificationStatus
  source: AttributeSource | null
}

/** カテゴリ。大分類 > 中分類 > 小分類 の木を上から順に返す */
export type Category = {
  id: number
  parent_id: number | null
  /** この段の名前 */
  name: string
  /** 大分類からつないだ名前 */
  path: string
  /** 上の分類から引き継いだ項目を含む */
  attribute_keys: string[]
  prompt_label_photo: boolean
  /** 子がない（出品で選べる） */
  leaf: boolean
}

/**
 * 出品できないもの・確かめてから出品するものの判定（04_要件一覧/出品禁止物のルール.md）。
 * none のとき code・label・message・ask は空文字。
 */
export type RestrictionLevel = 'block' | 'confirm' | 'none'
export type Restriction = { level: RestrictionLevel; code: string; label: string; message: string; ask: string }

/** 一覧のページ用（GET /restrictions）。block は reason、confirm は ask が入る */
export type RestrictionRule = { code: string; level: 'block' | 'confirm'; label: string; examples: string | string[]; reason?: string; ask?: string }

export type AnalyzeResult = {
  category_id: number
  name: string
  condition: Condition
  attributes: Attribute[]
  multiple_items: boolean
  prohibited: boolean
  missing_keys: string[]
  photo_hint: string
  restriction?: Restriction
  /** AI が写真と入力から作った説明文（80〜200字ほど）。作れなかったときは空。古いサーバーは返さない */
  generated_description?: string
  /** 出品の対話で聞く項目（聞く順）。傷や汚れ（必須）が分からなければ最初。古いサーバーは返さない */
  questions?: SellQuestion[]
}

/** 押すだけで答えられる選択肢。value はそのまま項目の値にする。condition は選んだときに合わせる商品の状態（傷や汚れだけ） */
export type SellChoice = { value: string; condition?: Condition }
/** 出品の対話で聞く項目。required は答えないと出品できない。choices が空なら自由に書いてもらう */
export type SellQuestion = { key: string; required: boolean; choices: SellChoice[] }

export type OwnItemSummary = {
  id: number
  name: string
  image_url: string
  status: ItemStatus
  accept_offers: boolean
  has_request: boolean
  /** 金額を相談中の人数・金額がまとまって購入を待っている人数（出品者に返るのは人数だけ。古いサーバーは返さない） */
  negotiating_count?: number
  matched_count?: number
}

export type OwnItem = OwnItemSummary & {
  category_id: number
  condition: Condition
  description: string
  images: { kind: ImageKind; url: string }[]
  attributes: Attribute[]
  /** null は、金額が必須になる前に空欄で登録された出品（金額を決めるまで相手を探さない） */
  min_price: number | null
  negotiation_style: NegotiationStyle
  shipping_method: ShippingMethod
  shipping_payer: ShippingPayer
  negotiation_id: number | null
  /** 金額がまとまった相手とのメッセージ。なければ null（古いサーバーは返さない） */
  conversation_id?: number | null
  /** 下調べ（その商品の公開情報の要約）。空なら、まだ調べていないか特定できなかった */
  knowledge: string
}

export type ItemCreate = {
  image_ids: string[]
  category_id: number
  name: string
  condition: Condition
  description: string
  attributes: Attribute[]
  /** 「これ以上なら売る」金額（必須） */
  min_price: number
  negotiation_style: NegotiationStyle
  shipping_method?: ShippingMethod
  shipping_payer?: ShippingPayer
  /** 「確かめてから出品」の注意を確かめた */
  restriction_confirmed?: boolean
}

export type ItemUpdate = Partial<Omit<ItemCreate, 'image_ids' | 'category_id' | 'min_price'>> & {
  min_price?: number
  accept_offers?: boolean
}

export const getCategories = () => request<Category[]>('/categories')

/** 出品できないもの・確かめてから出品するものの一覧（ログインなしで読める） */
export async function getRestrictions(lang: string): Promise<RestrictionRule[]> {
  const r = await request<RestrictionRule[] | { restrictions: RestrictionRule[] }>(`/restrictions?lang=${lang}`)
  return Array.isArray(r) ? r : (r?.restrictions ?? [])
}

/** エラーの本文に付いてくる判定を取り出す（422 prohibited_item など） */
export function restrictionOf(data: Record<string, unknown>): Restriction | null {
  const r = data.restriction as Partial<Restriction> | undefined
  if (!r || (r.level !== 'block' && r.level !== 'confirm')) return null
  return { level: r.level, code: r.code ?? '', label: r.label ?? '', message: r.message ?? '', ask: r.ask ?? '' }
}

export function uploadImage(kind: ImageKind, file: Blob) {
  const form = new FormData()
  form.append('kind', kind)
  form.append('file', file, 'photo.jpg')
  return request<{ image_id: string; url: string }>('/items/images', { method: 'POST', body: form })
}

export const analyzeItem = (imageIds: string[], description: string, signal?: AbortSignal) =>
  request<AnalyzeResult>('/items/analyze', { method: 'POST', body: { image_ids: imageIds, description }, signal })

export const createItem = (body: ItemCreate) => request<OwnItem>('/items', { method: 'POST', body })
export const listMyItems = () => request<OwnItemSummary[]>('/me/items')
export const getItem = (id: number) => request<OwnItem>(`/items/${id}`)
export const updateItem = (id: number, body: ItemUpdate) => request<OwnItem>(`/items/${id}`, { method: 'PATCH', body })
/**
 * 出品した商品に、あとから写真を足す（POST /items/images で送った写真の ID。1回に8枚まで）。
 * 足した写真だけを読み取り、未確認・推定の項目を埋める。食い違った値は書き換えずに conflicts に入る。
 * 読み取りに失敗しても写真は足され、analyzed が false になる。
 */
export async function addItemImages(id: number, imageIds: string[]) {
  const r = await request<{ item: OwnItem; filled?: string[] | null; conflicts?: { key: string; current: string; photo: string }[] | null; analyzed?: boolean }>(`/items/${id}/images`, {
    method: 'POST',
    body: { image_ids: imageIds },
  })
  return { item: r.item, filled: r.filled ?? [], conflicts: r.conflicts ?? [], analyzed: r.analyzed ?? true }
}

export const deleteItem = (id: number) => request<void>(`/items/${id}`, { method: 'DELETE' })

/** 候補の商品へのいいね（12/7）。何度呼んでも同じ。いいねは自分にだけ見え、出品者には見えない */
export const likeItem = (id: number) => request<{ liked: boolean }>(`/items/${id}/like`, { method: 'PUT' })
export const unlikeItem = (id: number) => request<{ liked: boolean }>(`/items/${id}/like`, { method: 'DELETE' })
