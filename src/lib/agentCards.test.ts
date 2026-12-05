import { describe, expect, it } from 'vitest'
import type { AgentSummary } from '../api/agent'
import { sideView, todoCards, todoCount, turnCard, turnCounts } from './agentCards'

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
    // 金額がまとまった候補（purchase）は、探しものごとの1枚（matched）になる
    expect(v.todos.map((c) => c.turnKind)).toEqual(['matched', 'rate'])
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

describe('複数の候補（1つの探しものに、金額がまとまった商品が3件まで）', () => {
  const purchase = (negotiation_id: number, intent_id: number, price: number) => turn('purchase', 'buy', { title: `探しもの${intent_id}`, negotiation_id, intent_id, price, deadline: '2026-12-08T00:40:00Z' })
  const a: AgentSummary = {
    ...empty,
    your_turn: [purchase(5, 9, 18000), purchase(6, 9, 17000), purchase(8, 11, 3000), turn('receive', 'buy', { order_id: 12, intent_id: 10 }), purchase(7, 9, 16500), turn('ship', 'sell', { order_id: 13, item_id: 1 })],
    negotiating: [
      // 探しもの 11 には、相談中の候補もある（やることに出ているので、行には出さない）
      { side: 'buy', title: '探しもの11', image_url: null, round: 1, max_rounds: 4, negotiation_id: 20, intent_id: 11, negotiating_count: 2, matched_count: 1 },
      { side: 'sell', title: '売る商品', image_url: null, round: 2, max_rounds: 4, negotiation_id: null, item_id: 30, agreed: true, negotiating_count: 2, matched_count: 1 },
      { side: 'sell', title: '相談だけ', image_url: null, round: 2, max_rounds: 4, negotiation_id: null, item_id: 31, agreed: false, negotiating_count: 3, matched_count: 0 },
    ],
  }
  it('探す側: 同じ探しものの候補は1枚にまとめ、件数を持つ。いちばん上に並び、押すと探しものの候補の一覧を開く', () => {
    const v = sideView(a, 'buy')
    expect(v.todos.map((c) => [c.status, c.key, c.matchedCount, c.link])).toEqual([
      ['matched', 'intent:9', 3, '/intents/9'],
      ['matched', 'intent:11', 1, '/intents/11'],
      ['receive', 'intent:10', 0, '/orders/12'],
    ])
    // まとめた1枚には、1件ごとの金額・期限を出さない
    expect(v.todos[0]).toMatchObject({ title: '探しもの9', price: null, deadline: null, turnKind: 'matched' })
    expect(v.rows).toEqual([])
  })
  it('探しものの ID がない購入手続きは、まとめずに交渉を開く', () => {
    const cards = todoCards({ your_turn: [turn('purchase', 'buy', { negotiation_id: 5 }), turn('purchase', 'buy', { negotiation_id: 6 })] })
    expect(cards.map((c) => [c.status, c.link])).toEqual([['purchase', '/negotiations/5'], ['purchase', '/negotiations/6']])
  })
  it('バッジ・やることリストの数は、まとめたあとの枚数', () => {
    expect(turnCounts(a)).toEqual({ buy: 3, sell: 1 })
    expect(todoCount(a)).toBe(4)
    expect(todoCount(null)).toBe(0)
  })
  it('売る側: 1つの出品につき1行。人数を持ち、出品の詳細を開く（交渉の画面は開かない）', () => {
    const rows = sideView(a, 'sell').rows
    expect(rows.map((c) => [c.key, c.status, c.matchedCount, c.negotiatingCount, c.link])).toEqual([
      ['item:30', 'waitingPurchase', 1, 2, '/items/30'],
      ['item:31', 'negotiating', 0, 3, '/items/31'],
    ])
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
