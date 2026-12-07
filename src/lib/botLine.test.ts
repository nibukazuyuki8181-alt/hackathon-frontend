import { describe, expect, it } from 'vitest'
import type { AgentCard } from './agentCards'
import { sellBotLine, shortName, wantsBotLine } from './botLine'
import type { CandidateGroup, CandidateTile, WantsView } from './intentProgress'

const card = (p: Partial<AgentCard>): AgentCard => ({
  key: 'k', group: 'negotiating', side: 'sell', title: '腕時計', imageUrl: null, price: null, status: 'negotiating',
  hasRequest: false, turnKind: null, deadline: null, matchedCount: 0, negotiatingCount: 0, link: '/', ...p,
})
const wants = (p: Partial<WantsView>): WantsView => ({ groups: [], todos: [], ongoing: [], trading: [], ended: [], ...p })
const tile = (kind: CandidateTile['kind'], isNew = false): CandidateTile => ({ negotiationId: 1, kind, name: null, price: null, imageUrl: null, isNew, link: '/', itemId: null, liked: false })
/** 探しものの候補の四角。matched・negotiating は件数、fresh はそのうち開いていない（NEW の）件数 */
const group = (title: string, matched: number, negotiating = 0, fresh = 0): CandidateGroup => ({
  intent: {} as CandidateGroup['intent'],
  title,
  matched,
  negotiating,
  tiles: [...Array.from({ length: matched }, (_, i) => tile('matched', i < fresh)), ...Array.from({ length: negotiating }, () => tile('negotiating'))],
})

describe('wantsBotLine', () => {
  it('候補がそろった探しものを、いちばん先に話す（1つなら名前つき）', () => {
    expect(wantsBotLine(wants({ groups: [group('父の誕生日プレゼント', 3, 1)] }))).toEqual({ kind: 'found', name: '父の誕生日プレゼント', n: 3 })
    expect(wantsBotLine(wants({ groups: [group('a', 2), group('b', 1), group('c', 0, 2)] }))).toEqual({ kind: 'found', name: null, n: 3 })
  })
  it('まだ開いていない候補があれば「新しい候補が◯件届きました」（NEW の件数）', () => {
    expect(wantsBotLine(wants({ groups: [group('a', 3, 0, 1), group('b', 2, 1, 1)] }))).toEqual({ kind: 'arrived', n: 2 })
    expect(wantsBotLine(wants({ groups: [group('a', 1, 0, 1)], todos: [card({ group: 'turn' })] }))).toEqual({ kind: 'arrived', n: 1 })
  })
  it('相談中だけの探しものは、進めている探しものに数える', () => {
    expect(wantsBotLine(wants({ groups: [group('a', 0, 2)], ongoing: [{} as WantsView['ongoing'][number]] }))).toEqual({ kind: 'searching', n: 2 })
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
