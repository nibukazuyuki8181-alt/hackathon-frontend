/**
 * 出品した商品に、あとから写真を足すときの純粋な処理（テストは itemPhotos.test.ts）。
 * 決まりは 04_要件一覧/実装指示_1204.md の I。
 */
import type { Attribute, ImageKind } from '../api/items'

/** 1回に足せる枚数と、1つの商品の合計の上限（バックエンドと同じ） */
export const ADD_MAX = 8
export const TOTAL_MAX = 20

/** 型番ラベルを見れば分かる項目 */
const LABEL_KEYS = ['model', 'pse_mark', 'max_output_w', 'capacity_mah', 'ports', 'storage_gb', 'capacity_l', 'brand', 'connection', 'size', 'material']

/**
 * 未確認の項目から、どの写真を撮ればよいかを決める。
 * ラベルで分かる項目が1つでもあれば「型番ラベル」、付属品だけなら「付属品」、傷や汚れだけなら「傷や汚れ」。
 */
export function photoKindFor(missingKeys: readonly string[]): ImageKind {
  if (missingKeys.some((k) => LABEL_KEYS.includes(k))) return 'label'
  if (missingKeys.includes('accessories')) return 'accessory'
  if (missingKeys.includes('damage')) return 'damage'
  return 'label'
}

/** いま選べる枚数（合計20枚まで・1回8枚まで） */
export function roomFor(currentCount: number): number {
  return Math.max(0, Math.min(ADD_MAX, TOTAL_MAX - currentCount))
}

export type PhotoConflict = { key: string; current: string; photo: string }
export type AddPhotosResult = { filled: string[]; conflicts: PhotoConflict[]; analyzed: boolean }

/** 結果の知らせの種類: 確認できた項目がある／新しく分かったことはない／読み取りはまだ */
export function resultKind(r: AddPhotosResult): 'filled' | 'nothing' | 'notAnalyzed' {
  if (r.filled.length > 0) return 'filled'
  return r.analyzed ? 'nothing' : 'notAnalyzed'
}

/**
 * 返り値の項目の名前（キー、または「型番」のような表示名）から、出品の項目を探す。
 * labels は表示名の表（texts.attributes）。
 */
export function findAttribute(name: string, attributes: readonly Attribute[], labels: Record<string, string>): Attribute | undefined {
  return attributes.find((a) => a.key === name) ?? attributes.find((a) => labels[a.key] === name)
}

/** 食い違った項目を、選んだ値で「利用者が確かめた値」にした項目の一覧を作る（PATCH /items/{id} に送る） */
export function resolveConflict(attributes: readonly Attribute[], key: string, value: string): Attribute[] {
  return attributes.map((a) => (a.key === key ? { key, value, verification_status: 'user_confirmed', source: 'user' } : a))
}
