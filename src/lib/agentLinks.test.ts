import { describe, expect, it } from 'vitest'
import { noticeLink, ownLink, roleTab, sideTab, turnLink } from './agentLinks'

describe('タブ・お知らせ・やることから開く画面', () => {
  it('新着メッセージは会話へ', () => {
    expect(noticeLink({ type: 'message', conversation_id: 3, negotiation_id: 5, order_id: null })).toBe('/messages/3')
  })
  it('取引があるお知らせは取引へ、なければ交渉へ', () => {
    expect(noticeLink({ type: 'sold', order_id: 12, negotiation_id: 5 })).toBe('/orders/12')
    expect(noticeLink({ type: 'agreed', order_id: null, negotiation_id: 5 })).toBe('/negotiations/5')
  })
  it('売り切れのお知らせは、探しものの候補の一覧へ（探しものが分からなければ交渉へ）', () => {
    expect(noticeLink({ type: 'sold_out', negotiation_id: 5, intent_id: 9 })).toBe('/intents/9')
    expect(noticeLink({ type: 'sold_out', negotiation_id: 5 })).toBe('/negotiations/5')
  })
  it('まとまらなかったお知らせで交渉がなければ、自分の出品・探しものへ', () => {
    expect(noticeLink({ type: 'negotiation_failed', item_id: 21 })).toBe('/items/21')
    expect(noticeLink({ type: 'expired', intent_id: 9 })).toBe('/intents/9')
  })
  it('やること: 購入手続きは交渉へ、発送・受け取り・取り消しの回答は取引へ、金額は出品へ', () => {
    expect(turnLink({ kind: 'purchase', negotiation_id: 5, intent_id: 9 })).toBe('/negotiations/5')
    expect(turnLink({ kind: 'ship', order_id: 12, negotiation_id: 5 })).toBe('/orders/12')
    expect(turnLink({ kind: 'receive', order_id: 12 })).toBe('/orders/12')
    expect(turnLink({ kind: 'cancel_respond', order_id: 12 })).toBe('/orders/12')
    expect(turnLink({ kind: 'set_price', item_id: 22 })).toBe('/items/22')
    expect(turnLink({ kind: 'request', item_id: 22, negotiation_id: null })).toBe('/items/22')
  })
  it('一覧の行は、自分の出品か探しものの詳細へ', () => {
    expect(ownLink({ item_id: 21, intent_id: null })).toBe('/items/21')
    expect(ownLink({ item_id: null, intent_id: 9 })).toBe('/intents/9')
  })
  it('どの ID もなければ、その側のタブへ（側が分からなければ「探す」）', () => {
    expect(ownLink({ side: 'sell' })).toBe('/sells')
    expect(ownLink({ side: 'buy' })).toBe('/wants')
    expect(ownLink({})).toBe('/wants')
    expect(turnLink({ kind: 'ship', side: 'sell' })).toBe('/sells')
    expect(noticeLink({ type: 'sold' })).toBe('/wants')
  })
  it('戻る先のタブ: 探す側・購入者は「探す」、売る側・出品者は「売る」', () => {
    expect(sideTab('buy')).toBe('/wants')
    expect(sideTab('sell')).toBe('/sells')
    expect(sideTab(undefined)).toBe('/wants')
    expect(roleTab('buyer')).toBe('/wants')
    expect(roleTab('seller')).toBe('/sells')
    expect(roleTab()).toBe('/wants')
  })
})
