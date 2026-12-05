/** メッセージの相手の表示（純粋な処理。テストは partner.test.ts） */

/** 相手のプロフィールのページ */
export const partnerPath = (conversationId: number) => `/messages/${conversationId}/partner`

/**
 * 相手の名前とアイコン。名前が空なら fallback（「取引の相手」）にする。
 * アイコンは、サーバーがまだ返さない（undefined）・空・文字列でないときは undefined にして、頭文字を出す。
 */
export function partnerOf(c: { partner_name?: string | null; partner_avatar_url?: unknown }, fallback: string): { name: string; avatarUrl: string | undefined } {
  const name = (c.partner_name ?? '').trim() || fallback
  const url = typeof c.partner_avatar_url === 'string' ? c.partner_avatar_url.trim() : ''
  return { name, avatarUrl: url || undefined }
}

/** 最近の評価として出す分（新しい順の先頭5件。配列でなければ空） */
export function recentRatings<T>(ratings: readonly T[] | null | undefined, max = 5): T[] {
  return Array.isArray(ratings) ? ratings.slice(0, max) : []
}
