import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { AgentSummary } from '../api/agent'
import { buildCards, turnCard } from '../lib/agentCards'
import { AgentCard } from './AgentCard'

const render = (card: ReturnType<typeof turnCard>) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <AgentCard card={card} />
    </MemoryRouter>,
  )
const count = (html: string, s: string) => html.split(s).length - 1
const empty: AgentSummary = { notices: [], your_turn: [], negotiating: [], trading: [], searching: [] }

describe('エージェントタブのカードの表示', () => {
  it('あなたの番（購入手続き）: 印・金額・3段目がいまの段・ボタン1つ', () => {
    const html = render(turnCard({ kind: 'purchase', side: 'buy', title: 'ダウンジャケット', image_url: null, price: 18000, deadline: '2026-12-07T00:40:00Z', negotiation_id: 5, intent_id: 9 }))
    expect(html).toContain('ダウンジャケット')
    expect(html).toContain('あなたの番')
    expect(html).toContain('¥18,000')
    expect(html).toContain('金額がまとまりました。購入手続きをしてください')
    expect(count(html, 'data-state="done"')).toBe(2)
    expect(count(html, 'data-state="now"')).toBe(1)
    expect(count(html, 'data-state="todo"')).toBe(2)
    expect(html).toContain('href="/negotiations/5"')
    expect(html).toContain('購入手続きへ')
    expect(count(html, '<a ')).toBe(1)
  })
  it('相談中: カード全体が詳細へのリンクで、往復が出る。ボタンと「あなたの番」は出ない', () => {
    const [card] = buildCards({ ...empty, negotiating: [{ side: 'sell', title: 'スニーカー', image_url: null, round: 2, max_rounds: 4, negotiation_id: 6, item_id: 21 }] })
    const html = render(card)
    expect(html).toContain('金額を相談しています（2 / 4 往復）')
    expect(html).toContain('href="/items/21"')
    expect(html).not.toContain('あなたの番')
    expect(count(html, 'data-state="now"')).toBe(1)
  })
  it('取り消しのやりとり中は、バーを出さない', () => {
    const html = render(turnCard({ kind: 'cancel_respond', side: 'sell', title: '文庫本セット', image_url: null, price: 2800, deadline: null, order_id: 12 }))
    expect(html).not.toContain('<ol')
    expect(html).toContain('取り消しの申請があります')
    expect(html).toContain('取り消しの申請に答える')
  })
  it('評価（rate）は、5段すべて完了の色で「評価する」', () => {
    const html = render(turnCard({ kind: 'rate', side: 'buy', title: 'iPad', image_url: null, price: 27500, deadline: null, order_id: 12 }))
    expect(count(html, 'data-state="done"')).toBe(5)
    expect(html).toContain('取引が終わりました。相手を評価してください')
    expect(html).toContain('評価する')
    expect(html).toContain('href="/orders/12?rate=1"')
  })
  it('お願いありの印と、止めているときの文', () => {
    const [card] = buildCards({ ...empty, searching: [{ side: 'sell', title: '充電器', image_url: null, item_id: 22, has_request: true, paused: true }] })
    const html = render(card)
    expect(html).toContain('お願いあり')
    expect(html).toContain('買い手探しを止めています')
  })
})
