import { describe, expect, it } from 'vitest'
import type { AgentSummary } from '../api/agent'
import { sideView, todoCards, turnCard, turnCounts } from './agentCards'

const empty: AgentSummary = { notices: [], your_turn: [], negotiating: [], trading: [], searching: [] }
const turn = (kind: string, side: 'buy' | 'sell', extra = {}) => ({ kind, side, title: 't', image_url: null, price: null, deadline: null, ...extra })
/** その側の一覧の1行目 */
const row = (side: 'buy' | 'sell', a: Partial<AgentSummary>) => sideView({ ...empty, ...a }, side).rows[0]

describe('一覧の行の状態と開く先', () => {
  it('相手を探している: 出品は出品の詳細、探しものは探しものの詳細へ', () => {
    expect(row('sell', { searching: [{ side: 'sell', title: 'a', image_url: 'https://x/p.jpg', item_id: 1, has_request: false, paused: false }] })).toMatchObject({
      status: 'searching',
      group: 'searching',
      imageUrl: 'https://x/p.jpg',
      link: '/items/1',
    })
    expect(row('buy', { searching: [{ side: 'buy', title: 'a', image_url: null, intent_id: 2, has_request: false, paused: false }] })).toMatchObject({ status: 'searching', link: '/intents/2' })
  })
  it('止めているときは paused、お願いがあれば印を付けて、お願いの位置を開く', () => {
    expect(row('sell', { searching: [{ side: 'sell', title: 'a', image_url: null, item_id: 1, has_request: true, paused: true }] })).toMatchObject({ status: 'paused', hasRequest: true, link: '/items/1#request' })
  })
  it('相談中（agreed が false・無い）は negotiating', () => {
    const base = { title: 'a', image_url: null, round: 2, max_rounds: 4, negotiation_id: 6 }
    expect(row('sell', { negotiating: [{ ...base, side: 'sell', item_id: 1, agreed: false }] })).toMatchObject({ status: 'negotiating', link: '/items/1' })
    expect(row('buy', { negotiating: [{ ...base, side: 'buy', intent_id: 9 }] })).toMatchObject({ status: 'negotiating', link: '/intents/9' })
  })
  it('まとまって購入を待つ（agreed が true）のは、出品側だけ', () => {
    const base = { title: 'a', image_url: null, round: 3, max_rounds: 4, negotiation_id: 6, agreed: true }
    expect(row('sell', { negotiating: [{ ...base, side: 'sell', item_id: 1 }] })).toMatchObject({ status: 'waitingPurchase' })
    expect(row('buy', { negotiating: [{ ...base, side: 'buy', intent_id: 9 }] })).toMatchObject({ status: 'negotiating' })
  })
  it('取引中: 発送待ち・受け取り待ち・取り消しの返事待ち。取引の画面を開く', () => {
    const base = { title: 'a', image_url: null, price: 2800, order_id: 12 }
    expect(row('buy', { trading: [{ ...base, state: 'awaiting_shipment', side: 'buy', intent_id: 9 }] })).toMatchObject({ status: 'awaitingShipment', price: 2800, link: '/orders/12' })
    expect(row('sell', { trading: [{ ...base, state: 'awaiting_receipt', side: 'sell', item_id: 1 }] })).toMatchObject({ status: 'awaitingReceipt', link: '/orders/12' })
    expect(row('buy', { trading: [{ ...base, state: 'awaiting_cancel_reply', side: 'buy' }] })).toMatchObject({ status: 'cancelWaiting' })
  })
  it('知らない状態でも落ちない（汎用の文）', () => {
    expect(row('buy', { trading: [{ state: 'new_state', side: 'buy', title: 'a', image_url: null, price: 1 }] })).toMatchObject({ status: 'other' })
  })
})

describe('やることのカード', () => {
  it('購入手続きは交渉へ、発送・受け取りは取引へ。金額と期限を持つ', () => {
    expect(turnCard(turn('purchase', 'buy', { negotiation_id: 5, intent_id: 9, price: 18000, deadline: '2026-12-07T00:40:00Z' }))).toMatchObject({
      group: 'turn',
      side: 'buy',
      status: 'purchase',
      turnKind: 'purchase',
      price: 18000,
      deadline: '2026-12-07T00:40:00Z',
      link: '/negotiations/5',
    })
    expect(turnCard(turn('ship', 'sell', { order_id: 12, item_id: 1 }))).toMatchObject({ status: 'ship', link: '/orders/12' })
    expect(turnCard(turn('receive', 'buy', { order_id: 12, intent_id: 9 }))).toMatchObject({ status: 'receive', link: '/orders/12' })
  })
  it('評価（rate）は、取引の画面を評価の入力つきで開く', () => {
    expect(turnCard(turn('rate', 'buy', { order_id: 12, intent_id: 9, price: 18000 }))).toMatchObject({ status: 'rate', turnKind: 'rate', link: '/orders/12?rate=1' })
  })
  it('金額を決める・お願いは出品の詳細へ（お願いは、お願いの位置まで）', () => {
    expect(turnCard(turn('set_price', 'sell', { item_id: 22 }))).toMatchObject({ status: 'setPrice', link: '/items/22' })
    expect(turnCard(turn('request', 'sell', { item_id: 22 }))).toMatchObject({ status: 'request', hasRequest: true, link: '/items/22#request' })
  })
  it('取り消しの申請・知らない種類', () => {
    expect(turnCard(turn('cancel_respond', 'sell', { order_id: 12 }))).toMatchObject({ status: 'cancelAsked', link: '/orders/12' })
    expect(turnCard(turn('something_new', 'sell'))).toMatchObject({ status: 'other', link: '/sells' })
  })
})

describe('側ごとの振り分け', () => {
  const summary: AgentSummary = {
    notices: [],
    your_turn: [turn('ship', 'sell', { order_id: 12, item_id: 1 }), turn('purchase', 'buy', { negotiation_id: 5, intent_id: 9 }), turn('rate', 'buy', { order_id: 30, intent_id: 11 })],
    trading: [
      { state: 'awaiting_shipment', side: 'buy', title: 'x', image_url: null, price: 1, order_id: 13, intent_id: 10 },
      { state: 'awaiting_receipt', side: 'sell', title: 'y', image_url: null, price: 1, order_id: 14, item_id: 20 },
    ],
    negotiating: [
      { side: 'sell', title: 'n', image_url: null, round: 1, max_rounds: 4, negotiation_id: 6, item_id: 21 },
      // 同じ探しもの（9）が、やることにも入っている
      { side: 'buy', title: 'dup', image_url: null, round: 4, max_rounds: 4, negotiation_id: 5, intent_id: 9, agreed: true },
    ],
    searching: [
      { side: 'sell', title: 's', image_url: null, item_id: 22, has_request: false, paused: false },
      { side: 'buy', title: 'w', image_url: null, intent_id: 12, has_request: false, paused: true },
    ],
  }
  it('探す側: やることは buy の your_turn、行は buy の残り', () => {
    const v = sideView(summary, 'buy')
    expect(v.todos.map((c) => c.turnKind)).toEqual(['purchase', 'rate'])
    expect(v.rows.map((c) => c.key)).toEqual(['intent:10', 'intent:12'])
    expect([...v.todos, ...v.rows].every((c) => c.side === 'buy')).toBe(true)
  })
  it('売る側: 行は、取引中 → 相談中 → 相手を探している、の順', () => {
    const v = sideView(summary, 'sell')
    expect(v.todos.map((c) => c.turnKind)).toEqual(['ship'])
    expect(v.rows.map((c) => c.group)).toEqual(['trading', 'negotiating', 'searching'])
    expect(v.rows.map((c) => c.key)).toEqual(['item:20', 'item:21', 'item:22'])
  })
  it('同じ商品・探しものは1つ（やることにあれば、行には出さない）', () => {
    const v = sideView(summary, 'buy')
    expect(v.rows.some((c) => c.key === 'intent:9')).toBe(false)
    const twice = sideView({ ...empty, trading: [summary.trading[1]], searching: [{ side: 'sell', title: 'y', image_url: null, item_id: 20, has_request: false, paused: false }] }, 'sell')
    expect(twice.rows.map((c) => c.group)).toEqual(['trading'])
  })
  it('出品と探しものの ID が同じ数字でも、別のもの', () => {
    const a = { ...empty, searching: [
      { side: 'sell' as const, title: 'a', image_url: null, item_id: 1, has_request: false, paused: false },
      { side: 'buy' as const, title: 'b', image_url: null, intent_id: 1, has_request: false, paused: false },
    ] }
    expect(sideView(a, 'sell').rows.map((c) => c.title)).toEqual(['a'])
    expect(sideView(a, 'buy').rows.map((c) => c.title)).toEqual(['b'])
  })
  it('両方のタブを合わせると、どれも消えない（知らない側は探す側に入れる）', () => {
    const odd = { ...summary, searching: [...summary.searching, { side: 'other' as 'buy', title: 'z', image_url: null, has_request: false, paused: false }] }
    const buy = sideView(odd, 'buy')
    const sell = sideView(odd, 'sell')
    expect(buy.todos.length + sell.todos.length).toBe(odd.your_turn.length)
    expect(buy.rows.map((c) => c.title)).toContain('z')
    // 行は、やることと重なる1件（探しもの 9）を除いた全部
    expect(buy.rows.length + sell.rows.length).toBe(odd.trading.length + odd.negotiating.length + odd.searching.length - 1)
  })
  it('何もなければ、どちらも空', () => {
    expect(sideView(empty, 'buy')).toEqual({ todos: [], rows: [] })
    expect(sideView(empty, 'sell')).toEqual({ todos: [], rows: [] })
  })
})

describe('バッジの数とやることリスト', () => {
  const a = { your_turn: [turn('ship', 'sell'), turn('purchase', 'buy'), turn('receive', 'buy')] }
  it('タブのバッジは、その側のやることの件数', () => {
    expect(turnCounts(a)).toEqual({ buy: 2, sell: 1 })
    expect(turnCounts(empty)).toEqual({ buy: 0, sell: 0 })
    expect(turnCounts(null)).toEqual({ buy: 0, sell: 0 })
  })
  it('2つのタブのバッジの合計は、右上のやることリストの数（your_turn の件数）と同じ', () => {
    const c = turnCounts(a)
    expect(c.buy + c.sell).toBe(a.your_turn.length)
    expect(todoCards({ ...empty, ...a })).toHaveLength(a.your_turn.length)
  })
})
