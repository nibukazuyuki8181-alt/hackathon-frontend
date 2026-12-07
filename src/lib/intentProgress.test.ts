import { describe, expect, it } from 'vitest'
import type { AgentSummary } from '../api/agent'
import type { IntentCandidate, OwnIntent } from '../api/intents'
import { candidateGroup, groupCount, intentProgress, stepFills, wantsView } from './intentProgress'

const cand = (status: string, id = 1): IntentCandidate => ({ negotiation_id: id, status, item_name: null, agreed_price: null, image_url: null, expires_at: null })
const intent = (id: number, extra: Partial<OwnIntent> = {}): OwnIntent => ({
  id,
  original_text: `探しもの${id}`,
  conditions: { category_id: 1, required: [], preferred: [], desired_condition: 'good', summary: '' },
  max_price: 1000,
  negotiation_style: 'balanced',
  status: 'active',
  negotiation_id: null,
  matched_count: 0,
  negotiating_count: 0,
  candidates: [],
  ...extra,
})
const empty: AgentSummary = { notices: [], your_turn: [], negotiating: [], trading: [], searching: [] }

describe('進み具合の段', () => {
  it('候補がなく探している: 2段目（探すと確かめるは区別できないのでまとめる）', () => {
    expect(intentProgress(intent(1))).toEqual({ phase: 'searching', step: 2, count: 0, active: true })
  })
  it('相談中の候補がある: 4段目と件数', () => {
    expect(intentProgress(intent(1, { status: 'negotiating', negotiating_count: 3 }))).toEqual({ phase: 'negotiating', step: 4, count: 3, active: true })
  })
  it('金額がまとまった候補がある: 相談中があっても5段目', () => {
    expect(intentProgress(intent(1, { status: 'negotiating', matched_count: 2, negotiating_count: 1 }))).toEqual({ phase: 'matched', step: 5, count: 2, active: true })
  })
  it('購入済み・止めている: 終わった扱い（件数が残っていても見ない）', () => {
    expect(intentProgress(intent(1, { status: 'fulfilled', matched_count: 1 }))).toEqual({ phase: 'fulfilled', step: 5, count: 0, active: false })
    expect(intentProgress(intent(1, { status: 'paused', negotiating_count: 2 }))).toEqual({ phase: 'paused', step: 0, count: 0, active: false })
  })
  it('件数を返さない古いサーバー: candidates から数える', () => {
    const old = intent(1, { status: 'negotiating', matched_count: undefined, negotiating_count: undefined, candidates: [cand('negotiating', 1), cand('negotiating', 2)] })
    expect(intentProgress(old)).toMatchObject({ phase: 'negotiating', count: 2 })
    const oldMatched = intent(1, { status: 'negotiating', matched_count: undefined, negotiating_count: undefined, candidates: [cand('matched', 1), cand('negotiating', 2)] })
    expect(intentProgress(oldMatched)).toMatchObject({ phase: 'matched', count: 1 })
  })
})

describe('バーの塗り方', () => {
  it('済んだ段は塗り、いまの段は半分、先は空', () => {
    expect(stepFills({ phase: 'negotiating', step: 4 })).toEqual(['full', 'full', 'full', 'half', 'empty'])
    expect(stepFills({ phase: 'searching', step: 2 })).toEqual(['full', 'half', 'empty', 'empty', 'empty'])
    expect(stepFills({ phase: 'matched', step: 5 })).toEqual(['full', 'full', 'full', 'full', 'half'])
  })
  it('購入済みは全部塗る', () => {
    expect(stepFills({ phase: 'fulfilled', step: 5 })).toEqual(['full', 'full', 'full', 'full', 'full'])
  })
})

const matchedCand = (id: number, extra: Partial<IntentCandidate> = {}): IntentCandidate => ({
  ...cand('matched', id),
  item_name: `商品${id}`,
  agreed_price: 1000 + id,
  image_url: `https://example.com/${id}.jpg`,
  ...extra,
})
const none = () => false
const all = () => true

describe('候補の写真の四角', () => {
  it('まとまった候補は写真・金額・商品の詳細へのリンク、相談中は写真なしで探しものの詳細へ', () => {
    const g = candidateGroup(intent(7, { status: 'negotiating', candidates: [matchedCand(10), cand('negotiating', 11)] }), all)
    expect(g).toMatchObject({ title: '探しもの7', matched: 1, negotiating: 1 })
    expect(g!.tiles).toEqual([
      { negotiationId: 10, kind: 'matched', name: '商品10', price: 1010, imageUrl: 'https://example.com/10.jpg', isNew: false, link: '/negotiations/10?intent=7', itemId: null, liked: false },
      { negotiationId: 11, kind: 'negotiating', name: null, price: null, imageUrl: null, isNew: false, link: '/intents/7', itemId: null, liked: false },
    ])
  })
  it('いいね: 商品の ID と、自分がいいねを付けているかを四角に渡す（古いサーバーは ID なし・いいねなし）', () => {
    const g = candidateGroup(intent(7, { candidates: [matchedCand(10, { item_id: 40, liked: true }), { ...cand('negotiating', 11), item_id: 41, liked: false }] }), all)
    expect(g!.tiles.map((x) => [x.itemId, x.liked])).toEqual([
      [40, true],
      [41, false],
    ])
  })
  it('開いたことのない、まとまった候補にだけ NEW を付ける（相談中には付けない）', () => {
    const seen = new Set([10])
    const g = candidateGroup(intent(7, { candidates: [matchedCand(10), matchedCand(12), cand('negotiating', 11)] }), (id) => seen.has(id))
    expect(g!.tiles.map((x) => [x.negotiationId, x.isNew])).toEqual([
      [10, false],
      [12, true],
      [11, false],
    ])
  })
  it('候補がない・購入済み・止めている探しものは四角にしない', () => {
    expect(candidateGroup(intent(1), none)).toBeNull()
    expect(candidateGroup(intent(1, { candidates: null }), none)).toBeNull()
    expect(candidateGroup(intent(1, { status: 'fulfilled', candidates: [matchedCand(1)] }), none)).toBeNull()
    expect(candidateGroup(intent(1, { status: 'paused', candidates: [cand('negotiating')] }), none)).toBeNull()
  })
  it('見出しの件数: まとまった候補があれば合計と相談中、相談中だけなら相談中の件数', () => {
    expect(groupCount({ matched: 3, negotiating: 1 })).toEqual({ kind: 'candidates', total: 4, negotiating: 1 })
    expect(groupCount({ matched: 1, negotiating: 0 })).toEqual({ kind: 'candidates', total: 1, negotiating: 0 })
    expect(groupCount({ matched: 0, negotiating: 2 })).toEqual({ kind: 'negotiating', n: 2 })
  })
})

describe('探すタブの区分', () => {
  const purchase = (intentId: number, negotiationId: number) => ({ kind: 'purchase', side: 'buy' as const, title: 't', image_url: null, price: 1000, deadline: null, intent_id: intentId, negotiation_id: negotiationId })

  it('候補が並んだ探しもの（まとまった・相談中）は写真の四角だけに出し、やることのカードにはしない', () => {
    const v = wantsView(
      { ...empty, your_turn: [purchase(1, 10), purchase(1, 11)] },
      [intent(1, { status: 'negotiating', matched_count: 2, candidates: [matchedCand(10), matchedCand(11)] }), intent(2, { status: 'negotiating', negotiating_count: 1, candidates: [cand('negotiating', 12)] }), intent(3)],
      none,
    )
    expect(v.groups.map((g) => [g.intent.id, g.matched, g.negotiating])).toEqual([
      [1, 2, 0],
      [2, 0, 1],
    ])
    expect(v.todos).toEqual([])
    expect(v.ongoing.map((r) => r.intent.id)).toEqual([3])
  })
  it('1件だけの候補も、ほかと同じく四角で出す（押すと商品の詳細。見送りはそこから）', () => {
    const v = wantsView({ ...empty, your_turn: [purchase(1, 10)] }, [intent(1, { status: 'negotiating', matched_count: 1, candidates: [matchedCand(10)] })], none)
    expect(v.groups[0].tiles).toMatchObject([{ kind: 'matched', isNew: true, link: '/negotiations/10?intent=1' }])
  })
  it('candidates を返さない古いサーバー: 候補のある探しものも「進行中」の行に出す', () => {
    const v = wantsView(empty, [intent(1, { status: 'negotiating', negotiating_count: 1, candidates: undefined })], none)
    expect(v.groups).toEqual([])
    expect(v.ongoing.map((r) => [r.intent.id, r.progress.phase])).toEqual([[1, 'negotiating']])
  })
  it('探しているは「進行中」、購入済み・止めているは「終わった探しもの」', () => {
    const v = wantsView(empty, [intent(2), intent(3, { status: 'fulfilled' }), intent(4, { status: 'paused' })], none)
    expect(v.ongoing.map((r) => [r.intent.id, r.progress.phase])).toEqual([[2, 'searching']])
    expect(v.ended.map((r) => [r.intent.id, r.progress.phase])).toEqual([
      [3, 'fulfilled'],
      [4, 'paused'],
    ])
  })
  it('取引中・受け取りなどのやることに出ている購入済みの探しものは、「終わった」に重ねて出さない', () => {
    const trading = [{ state: 'awaiting_shipment', side: 'buy' as const, title: 'a', image_url: null, price: 1000, order_id: 5, intent_id: 3 }]
    const receive = { kind: 'receive', side: 'buy' as const, title: 'b', image_url: null, price: 1000, deadline: null, order_id: 6, intent_id: 4 }
    const v = wantsView({ ...empty, trading, your_turn: [receive] }, [intent(3, { status: 'fulfilled' }), intent(4, { status: 'fulfilled' }), intent(5, { status: 'fulfilled' })], none)
    expect(v.trading).toHaveLength(1)
    expect(v.todos.map((c) => c.status)).toEqual(['receive'])
    expect(v.ended.map((r) => r.intent.id)).toEqual([5])
  })
  it('売る側のものは入れない', () => {
    const v = wantsView({ ...empty, your_turn: [{ kind: 'ship', side: 'sell', title: 's', image_url: null, price: 1, deadline: null, item_id: 1 }] }, [], none)
    expect(v.todos).toEqual([])
  })
})
