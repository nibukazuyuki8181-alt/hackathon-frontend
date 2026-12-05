/**
 * 「探す」「売る」タブと、やることリストに出すもの（1つの商品・1つの探しものにつき1つ）を、GET /me/agent の返り値から作る。
 * 純粋な処理にして、テストで確かめる（agentCards.test.ts）。文は画面の側（texts.agent）で付ける。
 */
import type { AgentNegotiating, AgentRefs, AgentSearching, AgentSide, AgentSummary, AgentTrading, AgentTurn } from '../api/agent'
import { ownLink, turnLink } from './agentLinks'

/** 詳細の画面の「この商品からのお願い」の位置（URL の # の部分） */
export const REQUEST_HASH = '#request'

export type CardGroup = 'turn' | 'trading' | 'negotiating' | 'searching'

/** いまの状態の種類（文そのものは texts.agent.row と texts.agent.todo） */
export type CardStatus =
  | 'searching'
  | 'paused'
  | 'negotiating'
  | 'waitingPurchase'
  | 'matched'
  | 'purchase'
  | 'ship'
  | 'awaitingShipment'
  | 'awaitingReceipt'
  | 'receive'
  | 'rate'
  | 'cancelAsked'
  | 'cancelWaiting'
  | 'setPrice'
  | 'request'
  | 'other'

export type AgentCard = {
  key: string
  group: CardGroup
  side: AgentSide
  title: string
  imageUrl: string | null
  /** 決まっている金額（なければ null） */
  price: number | null
  status: CardStatus
  /** 「お願いあり」の印 */
  hasRequest: boolean
  /** やることだけ: ボタンの種類（texts.agent.turn のキー）と期限 */
  turnKind: string | null
  deadline: string | null
  /** 金額がまとまっている件数（探す側は候補の数、売る側は購入を待っている人数）。なければ 0 */
  matchedCount: number
  /** 金額を相談中の件数（売る側は人数）。なければ 0 */
  negotiatingCount: number
  /** 押したときに開く画面 */
  link: string
}

/** やることの種類ごとの状態 */
const TURN: Record<string, CardStatus> = {
  purchase: 'purchase',
  ship: 'ship',
  receive: 'receive',
  // 取引が終わって、相手の評価だけが残っている
  rate: 'rate',
  cancel_respond: 'cancelAsked',
  set_price: 'setPrice',
  request: 'request',
}

/** 相手の番を待っている取引の状態 */
const TRADING: Record<string, CardStatus> = {
  awaiting_shipment: 'awaitingShipment',
  awaiting_receipt: 'awaitingReceipt',
  awaiting_cancel_reply: 'cancelWaiting',
}

/** 知らない側が返ってきても消えないように、売る側でなければ探す側として扱う */
const sideOf = (side: string): AgentSide => (side === 'sell' ? 'sell' : 'buy')

/** 同じ商品・同じ探しものを1つにまとめるための名前。出品か探しものの ID がなければ、取引・交渉の ID を使う */
function subjectKey(side: AgentSide, r: AgentRefs, fallback: string): string {
  if (side === 'sell' && r.item_id) return `item:${r.item_id}`
  if (side === 'buy' && r.intent_id) return `intent:${r.intent_id}`
  if (r.order_id) return `order:${r.order_id}`
  if (r.negotiation_id) return `negotiation:${r.negotiation_id}`
  return fallback
}

export function turnCard(t: AgentTurn, index = 0): AgentCard {
  const side = sideOf(t.side)
  return {
    key: subjectKey(side, t, `turn:${t.kind}:${index}`),
    group: 'turn',
    side,
    title: t.title,
    imageUrl: t.image_url ?? null,
    price: t.price ?? null,
    status: TURN[t.kind] ?? 'other',
    hasRequest: t.kind === 'request',
    turnKind: t.kind,
    deadline: t.deadline ?? null,
    matchedCount: 0,
    negotiatingCount: 0,
    link: t.kind === 'request' ? `${turnLink(t)}${REQUEST_HASH}` : turnLink(t),
  }
}

function tradingCard(x: AgentTrading, index: number): AgentCard {
  const side = sideOf(x.side)
  return {
    key: subjectKey(side, x, `trading:${index}`),
    group: 'trading',
    side,
    title: x.title,
    imageUrl: x.image_url ?? null,
    price: x.price ?? null,
    status: TRADING[x.state] ?? 'other',
    hasRequest: false,
    turnKind: null,
    deadline: null,
    matchedCount: 0,
    negotiatingCount: 0,
    link: x.order_id ? `/orders/${x.order_id}` : ownLink(x),
  }
}

function negotiatingCard(n: AgentNegotiating, index: number): AgentCard {
  const side = sideOf(n.side)
  const matchedCount = n.matched_count ?? 0
  // 金額がまとまって購入を待つのは、出品側だけ（購入者の側は「やること」にまとめて出る）
  const waiting = side === 'sell' && (n.agreed === true || matchedCount > 0)
  return {
    key: subjectKey(side, n, `negotiating:${index}`),
    group: 'negotiating',
    side,
    title: n.title,
    imageUrl: n.image_url ?? null,
    price: null,
    status: waiting ? 'waitingPurchase' : 'negotiating',
    hasRequest: false,
    turnKind: null,
    deadline: null,
    matchedCount,
    negotiatingCount: n.negotiating_count ?? 0,
    link: ownLink(n),
  }
}

function searchingCard(s: AgentSearching, index: number): AgentCard {
  const side = sideOf(s.side)
  return {
    key: subjectKey(side, s, `searching:${index}`),
    group: 'searching',
    side,
    title: s.title,
    imageUrl: s.image_url ?? null,
    price: null,
    status: s.paused ? 'paused' : 'searching',
    hasRequest: !!s.has_request,
    turnKind: null,
    deadline: null,
    matchedCount: 0,
    negotiatingCount: 0,
    // お願いがあるときは、詳細のお願いの位置まで下げる
    link: s.has_request ? `${ownLink(s)}${REQUEST_HASH}` : ownLink(s),
  }
}

/** 金額がまとまった商品がある探しもの（1つの探しものにつき1枚）。押すと、その探しものの候補の一覧（探しものの詳細の上部）を開く */
function matchedCard(first: AgentTurn, count: number): AgentCard {
  return {
    key: `intent:${first.intent_id}`,
    group: 'turn',
    side: 'buy',
    title: first.title,
    imageUrl: null,
    price: null,
    status: 'matched',
    hasRequest: false,
    turnKind: 'matched',
    deadline: null,
    matchedCount: count,
    negotiatingCount: 0,
    link: `/intents/${first.intent_id}`,
  }
}

/** 探しものに並んだ、金額がまとまった候補（your_turn の purchase。同じ探しものに3件まで）かどうか */
const isCandidate = (t: AgentTurn) => t.kind === 'purchase' && sideOf(t.side) === 'buy' && !!t.intent_id

/**
 * やること。右上の「やることリスト」・タブのバッジと同じ数になる。
 * 金額がまとまった候補は、探しものごとに1枚にまとめて先頭に置く（1つの探しものに3件まで並ぶ。選んで買うのは1つ）。
 * 残りは、返ってきた順にすべて。
 */
export function todoCards(a: Pick<AgentSummary, 'your_turn'>): AgentCard[] {
  const counts = new Map<number, number>()
  for (const t of a.your_turn) if (isCandidate(t)) counts.set(t.intent_id!, (counts.get(t.intent_id!) ?? 0) + 1)
  const matched: AgentCard[] = []
  const rest: AgentCard[] = []
  a.your_turn.forEach((t, i) => {
    if (!isCandidate(t)) return void rest.push(turnCard(t, i))
    const count = counts.get(t.intent_id!)
    if (count === undefined) return
    counts.delete(t.intent_id!)
    matched.push(matchedCard(t, count))
  })
  return [...matched, ...rest]
}

export type SideView = {
  /** その側の「やること」（ボタン付きのカード） */
  todos: AgentCard[]
  /** その側の残り（1行ずつ）。取引中 → 相談中 → 相手を探している、の順 */
  rows: AgentCard[]
}

/**
 * 「探す」（buy）・「売る」（sell）タブに出すもの。
 * 同じ商品・同じ探しものが2か所に入っていたら、先に出たほうだけを残す（やることが最優先。やることにあるものは行には出さない）。
 */
export function sideView(a: AgentSummary, side: AgentSide): SideView {
  const todos = todoCards(a).filter((c) => c.side === side)
  const seen = new Set(todos.map((c) => c.key))
  const rest = [...a.trading.map(tradingCard), ...a.negotiating.map(negotiatingCard), ...a.searching.map(searchingCard)]
  const rows = rest.filter((c) => {
    if (c.side !== side || seen.has(c.key)) return false
    seen.add(c.key)
    return true
  })
  return { todos, rows }
}

/** 下のタブのバッジの数: その側の「やること」の件数 */
export function turnCounts(a: Pick<AgentSummary, 'your_turn'> | null | undefined): Record<AgentSide, number> {
  const counts = { buy: 0, sell: 0 }
  if (a) for (const c of todoCards(a)) counts[c.side]++
  return counts
}

/** 右上の「やることリスト」とホームに出す数（2つのタブのバッジの合計と同じ） */
export function todoCount(a: Pick<AgentSummary, 'your_turn'> | null | undefined): number {
  return a ? todoCards(a).length : 0
}
