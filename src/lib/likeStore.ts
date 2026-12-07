
/**
 * 候補の商品への「いいね」（12/7）。押したらすぐ画面を変え（サーバーの返事を待たない）、失敗したら元に戻す。
 * 押した値は、この画面を開いている間、商品ごとに覚えておく（探すタブの四角と商品の詳細で同じ値を見せる。
 * 一覧の読み直しが、押す前に始まっていても、古い値に戻らない）。
 * 同じ商品への呼び出しは、押した順に1つずつ送る（いいね → 外す の順が入れかわらない）。
 */
export type LikeApi = { like: (itemId: number) => Promise<unknown>; unlike: (itemId: number) => Promise<unknown> }

export function createLikeStore(api: LikeApi) {
  const overrides = new Map<number, boolean>()
  const queues = new Map<number, Promise<unknown>>()
  const seqs = new Map<number, number>()
  const listeners = new Set<() => void>()
  let version = 0
  const emit = () => {
    version++
    for (const l of listeners) l()
  }
  const liked = (itemId: number, server: boolean) => overrides.get(itemId) ?? server

  return {
    subscribe(l: () => void) {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    version: () => version,
    liked,
    /** いいねを付ける・外す。返り値は、サーバーに届いたか（失敗したら、押す前の値に戻してある） */
    toggle(itemId: number, server: boolean): Promise<boolean> {
      const before = liked(itemId, server)
      const next = !before
      overrides.set(itemId, next)
      emit()
      const seq = (seqs.get(itemId) ?? 0) + 1
      seqs.set(itemId, seq)
      const run = (queues.get(itemId) ?? Promise.resolve())
        .then(() => (next ? api.like(itemId) : api.unlike(itemId)))
        .then(
          () => true,
          () => {
            // あとから押し直していれば、その結果に任せる
            if (seqs.get(itemId) === seq) {
              overrides.set(itemId, before)
              emit()
            }
            return false
          },
        )
      queues.set(itemId, run)
      return run
    },
  }
}
