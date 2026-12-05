import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { AgentSummary } from '../api/agent'
import { sideView, turnCard } from '../lib/agentCards'
import { StatusRow, TodoCard } from './AgentList'

const html = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>)
const count = (s: string, part: string) => s.split(part).length - 1
const empty: AgentSummary = { notices: [], your_turn: [], negotiating: [], trading: [], searching: [] }

describe('やることのカードの表示', () => {
  it('購入手続き: 名前・金額だけ・「期限：…」・「購入へ」。カード全体が1つのリンク', () => {
    const out = html(<TodoCard card={turnCard({ kind: 'purchase', side: 'buy', title: 'ダウンジャケット', image_url: null, price: 18000, deadline: '2026-12-07T00:40:00Z', negotiation_id: 5, intent_id: 9 })} />)
    expect(out).toContain('ダウンジャケット')
    expect(out).toContain('>¥18,000<')
    expect(out).toContain('期限：')
    expect(out).not.toContain('でまとまりました')
    expect(out).not.toContain('まで')
    expect(out).toContain('購入へ')
    expect(out).toContain('href="/negotiations/5"')
    expect(count(out, '<a ')).toBe(1)
    expect(out).not.toContain('あなたの番')
    // 探す側は写真を出さない
    expect(out).not.toContain('<img')
  })
  it('発送: 売る側は左に写真、「発送へ」', () => {
    const out = html(<TodoCard card={turnCard({ kind: 'ship', side: 'sell', title: '文庫本セット', image_url: 'https://x/p.jpg', price: 2800, deadline: null, order_id: 12, item_id: 1 })} />)
    expect(out).toContain('>¥2,800<')
    expect(out).not.toContain('で売れました')
    // 金額がない（古いサーバー）ときは、状態の一言
    expect(html(<TodoCard card={turnCard({ kind: 'ship', side: 'sell', title: 'a', image_url: null, price: null, deadline: null, order_id: 12 })} />)).toContain('売れました')
    expect(out).toContain('発送へ')
    expect(out).toContain('src="https://x/p.jpg"')
    expect(out).toContain('href="/orders/12"')
  })
  it('取り消しの申請・評価・知らない種類', () => {
    expect(html(<TodoCard card={turnCard({ kind: 'cancel_respond', side: 'sell', title: 'a', image_url: null, price: 2800, deadline: null, order_id: 12 })} />)).toContain('取り消しの申請があります')
    const rate = html(<TodoCard card={turnCard({ kind: 'rate', side: 'buy', title: 'iPad', image_url: null, price: 27500, deadline: null, order_id: 12 })} />)
    expect(rate).toContain('取引が終わりました')
    expect(rate).toContain('評価する')
    expect(rate).toContain('href="/orders/12?rate=1"')
    const other = html(<TodoCard card={turnCard({ kind: 'something_new', side: 'buy', title: 'a', image_url: null, price: null, deadline: null })} />)
    expect(other).toContain('確認することがあります')
    expect(other).toContain('開く')
  })
})

describe('複数の候補の表示', () => {
  it('探す側: 探しものの名前と「◯件 見つかりました」「見る」。金額は出さず、候補の一覧へ', () => {
    const purchase = (negotiation_id: number, price: number) => ({ kind: 'purchase', side: 'buy' as const, title: 'ダウンジャケット', image_url: 'https://x/p.jpg', price, deadline: '2026-12-07T00:40:00Z', negotiation_id, intent_id: 9 })
    const todos = sideView({ ...empty, your_turn: [purchase(5, 18000), purchase(6, 17000)] }, 'buy').todos
    expect(todos).toHaveLength(1)
    const out = html(<TodoCard card={todos[0]} />)
    expect(out).toContain('ダウンジャケット')
    expect(out).toContain('2件 見つかりました')
    expect(out).toContain('見る')
    expect(out).toContain('href="/intents/9"')
    expect(out).not.toContain('¥')
  })
  it('売る側: 名前の下に人数だけ（金額は出さない）。出品の詳細へ', () => {
    const row = (negotiating_count: number, matched_count: number) =>
      html(<StatusRow card={sideView({ ...empty, negotiating: [{ side: 'sell', title: 'スニーカー', image_url: null, round: 2, max_rounds: 4, negotiation_id: null, item_id: 21, agreed: matched_count > 0, negotiating_count, matched_count }] }, 'sell').rows[0]} />)
    expect(row(2, 0)).toContain('2人と金額を相談中')
    expect(row(0, 1)).toContain('1人と金額がまとまっています')
    const both = row(2, 1)
    expect(both).toContain('1人と金額がまとまっています・2人と金額を相談中')
    expect(both).toContain('href="/items/21"')
    expect(both).not.toContain('negotiations')
    expect(both).not.toContain('¥')
  })
})

describe('一覧の行の表示', () => {
  const rowOf = (side: 'buy' | 'sell', a: Partial<AgentSummary>) => html(<StatusRow card={sideView({ ...empty, ...a }, side).rows[0]} />)
  it('探す側: 名前と状態の一言だけ（写真なし）', () => {
    const out = rowOf('buy', { searching: [{ side: 'buy', title: 'ワイヤレスイヤホン', image_url: null, intent_id: 3, has_request: false, paused: false }] })
    expect(out).toContain('ワイヤレスイヤホン')
    expect(out).toContain('探しています')
    expect(out).toContain('href="/intents/3"')
    expect(out).not.toContain('買い手')
  })
  it('売る側: 相談中は「金額を相談中」（往復の数は出さない）', () => {
    const out = rowOf('sell', { negotiating: [{ side: 'sell', title: 'スニーカー', image_url: null, round: 2, max_rounds: 4, negotiation_id: 6, item_id: 21 }] })
    expect(out).toContain('金額を相談中')
    expect(out).not.toContain('往復')
    expect(out).toContain('href="/items/21"')
  })
  it('状態の一言: 発送待ち・受け取り待ち・購入待ち・止めています', () => {
    const base = { title: 'a', image_url: null, price: 1, order_id: 12 }
    expect(rowOf('buy', { trading: [{ ...base, state: 'awaiting_shipment', side: 'buy', intent_id: 9 }] })).toContain('発送待ち')
    expect(rowOf('sell', { trading: [{ ...base, state: 'awaiting_receipt', side: 'sell', item_id: 1 }] })).toContain('受け取り待ち')
    expect(rowOf('sell', { negotiating: [{ side: 'sell', title: 'a', image_url: null, round: 3, max_rounds: 4, negotiation_id: 6, item_id: 1, agreed: true }] })).toContain('購入待ち')
    expect(rowOf('buy', { searching: [{ side: 'buy', title: 'a', image_url: null, intent_id: 3, has_request: false, paused: true }] })).toContain('止めています')
    expect(rowOf('sell', { searching: [{ side: 'sell', title: 'a', image_url: null, item_id: 3, has_request: false, paused: false }] })).toContain('買い手を探しています')
  })
  it('お願いがある出品は「お願いあり」の印で、お願いの位置を開く', () => {
    const out = rowOf('sell', { searching: [{ side: 'sell', title: '充電器', image_url: null, item_id: 22, has_request: true, paused: false }] })
    expect(out).toContain('お願いあり')
    expect(out).toContain('href="/items/22#request"')
  })
})
