import type { OwnItemSummary } from '../api/items'
import { texts } from '../texts/ja'

type Key = keyof typeof texts.items.status

/** 出品の状態の文を選ぶ（商品を主語にした文。文そのものは文言ファイル） */
export function itemStatusKey(item: Pick<OwnItemSummary, 'status' | 'accept_offers'>): Key {
  if (item.status === 'sold') return 'sold'
  if (item.status === 'negotiating') return 'negotiating'
  return item.accept_offers ? 'active' : 'paused'
}

/** 状態の色。進行中は青、そのほかは灰色 */
export function itemStatusColor(key: Key): string {
  return key === 'negotiating' ? 'var(--color-primary)' : 'var(--color-text-sub)'
}
