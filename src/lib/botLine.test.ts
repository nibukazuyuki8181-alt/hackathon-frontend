import { describe, expect, it } from 'vitest'
import type { AgentCard } from './agentCards'
import { sellBotLine, shortName, wantsBotLine } from './botLine'
import type { WantsView } from './intentProgress'

const card = (p: Partial<AgentCard>): AgentCard => ({
  key: 'k', group: 'negotiating', side: 'sell', title: '腕時計', imageUrl: null, price: null, status: 'negotiating',
  hasRequest: false, turnKind: null, deadline: null, matchedCount: 0, negotiatingCount: 0, link: '/', ...p,
})
const wants = (p: Partial<WantsView>): WantsView => ({ found: [], todos: [], ongoing: [], trading: [], ended: [], ...p })

describe('wantsBotLine', () => {
  it('候補がそろった探しものを、いちばん先に話す（1つなら名前つき）', () => {
    expect(wantsBotLine(wants({ found: [card({ title: '父の誕生日プレゼント', matchedCount: 3 })] }))).toEqual({ kind: 'found', name: '父の誕生日プレゼント', n: 3 })
    expect(wantsBotLine(wants({ found: [card({ matchedCount: 2 }), card({ matchedCount: 1 })] }))).toEqual({ kind: 'found', name: null, n: 3 })
  })
  it('何もなければ話さない', () => {
    expect(wantsBotLine(wants({}))).toBeNull()
  })
})

describe('sellBotLine', () => {
  it('発送のやることは「売れました」', () => {
    expect(sellBotLine({ todos: [card({ group: 'turn', turnKind: 'ship', title: '傘' })], rows: [] })).toEqual({ kind: 'sold', name: '傘' })
  })
  it('やることが2つ以上なら、件数を話す', () => {
    expect(sellBotLine({ todos: [card({ group: 'turn', turnKind: 'ship' }), card({ group: 'turn', turnKind: 'ship' })], rows: [] })).toEqual({ kind: 'turns', n: 2 })
  })
  it('いちばん多くの人と相談している商品を話す', () => {
    const rows = [card({ title: 'A', negotiatingCount: 2 }), card({ title: 'B', negotiatingCount: 5 })]
    expect(sellBotLine({ todos: [], rows })).toEqual({ kind: 'negotiating', name: 'B', n: 5 })
  })
  it('相談がなければ、出品の数を話す。取引中だけなら話さない', () => {
    expect(sellBotLine({ todos: [], rows: [card({ status: 'searching', group: 'searching' })] })).toEqual({ kind: 'listed', n: 1 })
    expect(sellBotLine({ todos: [], rows: [card({ group: 'trading', status: 'awaitingReceipt' })] })).toBeNull()
  })
})

describe('shortName', () => {
  it('長い名前は短く切る', () => {
    expect(shortName('あいうえおかきくけこさしすせそたちつてと', 10)).toBe('あいうえおかきくけ…')
  })
})
