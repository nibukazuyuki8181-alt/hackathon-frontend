/** メッセージの取り込み（純粋な処理。テストは chatMessages.test.ts） */

export type HasId = { id: number }

/**
 * 今あるメッセージに、新しく届いたものを混ぜる。同じ id は1つにし、id の順に並べる。
 * 自分が送った直後に、それより前の番号の相手の発言が遅れて届いても取りこぼさない。
 */
export function mergeMessages<T extends HasId>(prev: readonly T[], incoming: readonly T[]): T[] {
  if (incoming.length === 0) return prev as T[]
  const byId = new Map<number, T>()
  for (const m of prev) byId.set(m.id, m)
  let changed = false
  for (const m of incoming) {
    if (!byId.has(m.id)) changed = true
    byId.set(m.id, m)
  }
  if (!changed) return prev as T[]
  return [...byId.values()].sort((a, b) => a.id - b.id)
}

/**
 * 次に「これより後」を取りにいく位置。サーバーから読み込んだ分だけで進める
 * （自分が送ったメッセージの id で進めると、その間に届いていた相手の発言を飛ばしてしまう）。
 */
export function nextCursor(cursor: number, fetched: readonly HasId[]): number {
  return fetched.reduce((max, m) => (m.id > max ? m.id : max), cursor)
}
