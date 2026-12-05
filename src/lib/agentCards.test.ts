import { describe, expect, it } from 'vitest'
import type { AgentSummary } from '../api/agent'
import { buildCards, countCards, stepState, turnCard } from './agentCards'

const empty: AgentSummary = { notices: [], your_turn: [], negotiating: [], trading: [], searching: [] }
const turn = (kind: string, side: 'buy' | 'sell', extra = {}) => ({ kind, side, title: 't', image_url: null, price: null, deadline: null, ...extra })
const one = (a: Partial<AgentSummary>) => buildCards({ ...empty, ...a })[0]

describe('どの段にいるか（G-3 の表）', () => {
  it('相手を探している: 売る側も探す側も 1', () => {
    expect(one({ searching: [{ side: 'sell', title: 'a', image_url: null, item_id: 1, has_request: false, paused: false }] })).toMatchObject({ step: 1, status: 'searching', group: 'searching', link: '/items/1' })
    expect(one({ searching: [{ side: 'buy', title: 'a', image_url: null, intent_id: 2, has_request: false, paused: false }] })).toMatchObject({ step: 1, status: 'searching', link: '/intents/2' })
  })
  it('止めているときは「止めています」、お願いがあれば印を付ける', () => {
    expect(one({ searching: [{ side: 'sell', title: 'a', image_url: null, item_id: 1, has_request: true, paused: true }] })).toMatchObject({ step: 1, status: 'paused', hasRequest: true, link: '/items/1#request' })
  })
  it('相談中（agreed が false・無い）は 2。往復を持つ', () => {
    const base = { title: 'a', image_url: null, round: 2, max_rounds: 4, negotiation_id: 6 }
    expect(one({ negotiating: [{ ...base, side: 'sell', item_id: 1, agreed: false }] })).toMatchObject({ step: 2, status: 'negotiating', round: { now: 2, max: 4 } })
    expect(one({ negotiating: [{ ...base, side: 'buy', intent_id: 9 }] })).toMatchObject({ step: 2, status: 'negotiating' })
  })
  it('まとまって購入を待つ（agreed が true）は、出品側だけ 3', () => {
    const base = { title: 'a', image_url: null, round: 3, max_rounds: 4, negotiation_id: 6, agreed: true }
    expect(one({ negotiating: [{ ...base, side: 'sell', item_id: 1 }] })).toMatchObject({ step: 3, status: 'waitingPurchase' })
    expect(one({ negotiating: [{ ...base, side: 'buy', intent_id: 9 }] })).toMatchObject({ step: 2, status: 'negotiating' })
  })
  it('あなたの番: 購入手続きは探す側の 3、発送は売る側の 4、受け取りは探す側の 5', () => {
    expect(turnCard(turn('purchase', 'buy', { negotiation_id: 5, intent_id: 9, price: 18000, deadline: '2026-12-07T00:40:00Z' }))).toMatchObject({
      step: 3,
      status: 'purchase',
      turnKind: 'purchase',
      price: 18000,
      deadline: '2026-12-07T00:40:00Z',
      link: '/negotiations/5',
    })
    expect(turnCard(turn('ship', 'sell', { order_id: 12, item_id: 1 }))).toMatchObject({ step: 4, status: 'ship', link: '/orders/12' })
    expect(turnCard(turn('receive', 'buy', { order_id: 12, intent_id: 9 }))).toMatchObject({ step: 5, status: 'receive', link: '/orders/12' })
  })
  it('評価（rate）は5段すべて完了。取引の画面を評価の入力つきで開く', () => {
    const card = turnCard(turn('rate', 'buy', { order_id: 12, intent_id: 9, price: 18000 }))
    expect(card).toMatchObject({ step: 6, status: 'rate', turnKind: 'rate', link: '/orders/12?rate=1' })
    expect([0, 1, 2, 3, 4].map((i) => stepState(card.step ?? 0, i))).toEqual(['done', 'done', 'done', 'done', 'done'])
  })
  it('金額を決める（set_price）は売る側の 1', () => {
    expect(turnCard(turn('set_price', 'sell', { item_id: 22 }))).toMatchObject({ step: 1, status: 'setPrice', link: '/items/22' })
  })
  it('取引中: 発送待ちは 4、受け取り待ちは 5', () => {
    const base = { title: 'a', image_url: null, price: 2800, order_id: 12 }
    expect(one({ trading: [{ ...base, state: 'awaiting_shipment', side: 'buy', intent_id: 9 }] })).toMatchObject({ step: 4, status: 'awaitingShipment', price: 2800, link: '/orders/12' })
    expect(one({ trading: [{ ...base, state: 'awaiting_receipt', side: 'sell', item_id: 1 }] })).toMatchObject({ step: 5, status: 'awaitingReceipt' })
  })
  it('取り消しのやりとり中は、バーを出さない', () => {
    expect(turnCard(turn('cancel_respond', 'sell', { order_id: 12 }))).toMatchObject({ step: null, status: 'cancelAsked' })
    expect(one({ trading: [{ state: 'awaiting_cancel_reply', side: 'buy', title: 'a', image_url: null, price: 1, order_id: 12 }] })).toMatchObject({ step: null, status: 'cancelWaiting' })
  })
  it('知らない種類でも落ちない（バーなし・汎用の文）', () => {
    expect(turnCard(turn('something_new', 'sell'))).toMatchObject({ step: null, status: 'other' })
    expect(one({ trading: [{ state: 'new_state', side: 'buy', title: 'a', image_url: null, price: 1 }] })).toMatchObject({ step: null, status: 'other' })
  })
})

describe('カードの並びと数', () => {
  const summary: AgentSummary = {
    notices: [],
    your_turn: [turn('ship', 'sell', { order_id: 12, item_id: 1 }), turn('purchase', 'buy', { negotiation_id: 5, intent_id: 9 })],
    trading: [{ state: 'awaiting_shipment', side: 'buy', title: 'x', image_url: null, price: 1, order_id: 13, intent_id: 10 }],
    negotiating: [
      { side: 'sell', title: 'n', image_url: null, round: 1, max_rounds: 4, negotiation_id: 6, item_id: 21 },
      // 同じ探しもの（9）が、あなたの番にも入っている
      { side: 'buy', title: 'dup', image_url: null, round: 4, max_rounds: 4, negotiation_id: 5, intent_id: 9, agreed: true },
    ],
    searching: [{ side: 'sell', title: 's', image_url: null, item_id: 22, has_request: false, paused: false }],
  }
  it('あなたの番 → 取引中 → 相談中 → 相手を探している、の順', () => {
    expect(buildCards(summary).map((c) => c.group)).toEqual(['turn', 'turn', 'trading', 'negotiating', 'searching'])
  })
  it('同じ商品・探しものは1枚（あなたの番を残す）', () => {
    const cards = buildCards(summary)
    expect(cards.filter((c) => c.key === 'intent:9')).toHaveLength(1)
    expect(cards.find((c) => c.key === 'intent:9')?.group).toBe('turn')
  })
  it('出品と探しものの ID が同じ数字でも、別のカード', () => {
    const cards = buildCards({ ...empty, searching: [
      { side: 'sell', title: 'a', image_url: null, item_id: 1, has_request: false, paused: false },
      { side: 'buy', title: 'b', image_url: null, intent_id: 1, has_request: false, paused: false },
    ] })
    expect(cards).toHaveLength(2)
  })
  it('数字3つ: 確認すること・進行中（相談中＋取引中）・相手を探している', () => {
    expect(countCards(buildCards(summary))).toEqual({ turn: 2, progress: 2, searching: 1 })
    expect(countCards(buildCards(empty))).toEqual({ turn: 0, progress: 0, searching: 0 })
  })
})

describe('バーの段の見た目', () => {
  it('終わった段・いまの段・これからの段', () => {
    expect([0, 1, 2, 3, 4].map((i) => stepState(3, i))).toEqual(['done', 'done', 'now', 'todo', 'todo'])
    expect([0, 1, 2, 3, 4].map((i) => stepState(1, i))).toEqual(['now', 'todo', 'todo', 'todo', 'todo'])
    expect([0, 1, 2, 3, 4].map((i) => stepState(5, i))).toEqual(['done', 'done', 'done', 'done', 'now'])
  })
})
