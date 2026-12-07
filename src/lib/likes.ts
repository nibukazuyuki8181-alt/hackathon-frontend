import { useSyncExternalStore } from 'react'
import { likeItem, unlikeItem } from '../api/items'
import { createLikeStore } from './likeStore'

/** 画面全体で1つ（探すタブの四角と商品の詳細で、同じ値を見せる。決まりは likeStore.ts） */
const store = createLikeStore({ like: likeItem, unlike: unlikeItem })

/** 商品のいいねの、いまの値と、付ける・外す関数。server はサーバーが返した値 */
export function useLike(itemId: number, server: boolean): [boolean, () => Promise<boolean>] {
  useSyncExternalStore(store.subscribe, store.version)
  return [store.liked(itemId, server), () => store.toggle(itemId, server)]
}
