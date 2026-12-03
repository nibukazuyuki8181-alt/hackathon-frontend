/** 出品の下書きと、やることリストの API */
import { request } from './client'
import type { Attribute, Condition, ImageKind, NegotiationStyle } from './items'

/** 下書きの中身（出品フォームの状態そのまま。サーバーが読むのは name と photos[].image_id だけ） */
export type DraftData = {
  name: string
  category_id: number | null
  condition: Condition
  description: string
  min_price: string
  style: NegotiationStyle
  attributes: Record<string, Attribute>
  /** 出品者が手で直した項目（読み取りで上書きしない） */
  edited: string[]
  photos: { image_id: string; kind: ImageKind }[]
}

export type Draft = {
  id: number
  name: string
  data?: DraftData
  /** まだ出品に使われていない写真（期限付きURL） */
  images: { id: string; kind: ImageKind; url: string }[]
  updated_at: string
}

export const listDrafts = () => request<Draft[]>('/me/drafts')
export const getDraft = (id: number) => request<Draft>(`/drafts/${id}`)
export const createDraft = (data: DraftData) => request<Draft>('/drafts', { method: 'POST', body: { data } })
export const updateDraft = (id: number, data: DraftData) => request<Draft>(`/drafts/${id}`, { method: 'PUT', body: { data } })
export const deleteDraft = (id: number) => request<void>(`/drafts/${id}`, { method: 'DELETE' })

export type TodoKind = 'approve' | 'ship' | 'draft'
export type Todo = { kind: TodoKind; ref_id: number; title: string; link: string; deadline: string | null; at: string }
export const listTodos = () => request<Todo[]>('/me/todos')
