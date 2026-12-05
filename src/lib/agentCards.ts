/**
 * エージェントタブのカード（1つの商品・1つの探しものにつき1枚）を、GET /me/agent の返り値から作る。
 * どの段にいるかの決め方は 04_要件一覧/実装指示_1204.md の G-3 の表のとおり。
 * 純粋な処理にして、テストで確かめる（agentCards.test.ts）。文は画面の側（texts.agent）で付ける。
 */
import type { AgentNegotiating, AgentRefs, AgentSearching, AgentSide, AgentSummary, AgentTrading, AgentTurn } from '../api/agent'
import { ownLink, turnLink } from './agentLinks'

/** 詳細の画面の「この商品からのお願い」の位置（URL の # の部分） */
export const REQUEST_HASH = '#request'

/** 進み具合の段の数（売る: 買い手を探す → 金額を相談 → 購入を待つ → 発送する → 受け取りを待つ） */
export const STEP_COUNT = 5

export type CardGroup = 'turn' | 'trading' | 'negotiating' | 'searching'

/** いまの状況の文の種類（文そのものは texts.agent.status） */
export type CardStatus =
  | 'searching'
  | 'paused'
  | 'negotiating'
  | 'waitingPurchase'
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
  /** いまの段（1〜5。6 は5段すべて完了）。取り消しのやりとり中などバーを出さないときは null */
  step: number | null
  status: CardStatus
  /** 相談中の往復（status が negotiating のとき） */
  round?: { now: number; max: number }
  /** 「お願いあり」の印 */
  hasRequest: boolean
  /** あなたの番のカードだけ: ボタンの種類（texts.agent.turn のキー）と期限 */
  turnKind: string | null
  deadline: string | null
  /** 押したとき（あなたの番ならボタン）に開く画面 */
  link: string
}

/** あなたの番の種類ごとの段と文（G-3 の表） */
const TURN: Record<string, { step: number | null; status: CardStatus }> = {
  purchase: { step: 3, status: 'purchase' },
  ship: { step: 4, status: 'ship' },
  receive: { step: 5, status: 'receive' },
  // 取引が終わって、相手の評価だけが残っている。バーは5段すべて完了
  rate: { step: STEP_COUNT + 1, status: 'rate' },
  cancel_respond: { step: null, status: 'cancelAsked' },
  set_price: { step: 1, status: 'setPrice' },
  request: { step: 1, status: 'request' },
}

/** 相手の番を待っている取引の段と文 */
const TRADING: Record<string, { step: number | null; status: CardStatus }> = {
  awaiting_shipment: { step: 4, status: 'awaitingShipment' },
  awaiting_receipt: { step: 5, status: 'awaitingReceipt' },
  awaiting_cancel_reply: { step: null, status: 'cancelWaiting' },
}

/** 同じ商品・同じ探しものを1枚にまとめるための名前。出品か探しものの ID がなければ、取引・交渉の ID を使う */
function subjectKey(side: AgentSide, r: AgentRefs, fallback: string): string {
  if (side === 'sell' && r.item_id) return `item:${r.item_id}`
  if (side === 'buy' && r.intent_id) return `intent:${r.intent_id}`
  if (r.order_id) return `order:${r.order_id}`
  if (r.negotiation_id) return `negotiation:${r.negotiation_id}`
  return fallback
}

export function turnCard(t: AgentTurn, index = 0): AgentCard {
  const def = TURN[t.kind] ?? { step: null, status: 'other' as const }
  return {
    key: subjectKey(t.side, t, `turn:${t.kind}:${index}`),
    group: 'turn',
    side: t.side,
    title: t.title,
    imageUrl: t.image_url ?? null,
    price: t.price ?? null,
    step: def.step,
    status: def.status,
    hasRequest: t.kind === 'request',
    turnKind: t.kind,
    deadline: t.deadline ?? null,
    link: t.kind === 'request' ? `${turnLink(t)}${REQUEST_HASH}` : turnLink(t),
  }
}

function tradingCard(x: AgentTrading, index: number): AgentCard {
  const def = TRADING[x.state] ?? { step: null, status: 'other' as const }
  return {
    key: subjectKey(x.side, x, `trading:${index}`),
    group: 'trading',
    side: x.side,
    title: x.title,
    imageUrl: x.image_url ?? null,
    price: x.price ?? null,
    step: def.step,
    status: def.status,
    hasRequest: false,
    turnKind: null,
    deadline: null,
    link: x.order_id ? `/orders/${x.order_id}` : ownLink(x),
  }
}

function negotiatingCard(n: AgentNegotiating, index: number): AgentCard {
  // 金額がまとまって購入を待つ段は、出品側だけ（購入者の側は「あなたの番」の購入手続きになる）
  const waiting = n.agreed === true && n.side === 'sell'
  return {
    key: subjectKey(n.side, n, `negotiating:${index}`),
    group: 'negotiating',
    side: n.side,
    title: n.title,
    imageUrl: n.image_url ?? null,
    price: null,
    step: waiting ? 3 : 2,
    status: waiting ? 'waitingPurchase' : 'negotiating',
    round: waiting ? undefined : { now: n.round, max: n.max_rounds },
    hasRequest: false,
    turnKind: null,
    deadline: null,
    link: ownLink(n),
  }
}

function searchingCard(s: AgentSearching, index: number): AgentCard {
  return {
    key: subjectKey(s.side, s, `searching:${index}`),
    group: 'searching',
    side: s.side,
    title: s.title,
    imageUrl: s.image_url ?? null,
    price: null,
    step: 1,
    status: s.paused ? 'paused' : 'searching',
    hasRequest: !!s.has_request,
    turnKind: null,
    deadline: null,
    // お願いがあるときは、詳細のお願いの位置まで下げる
    link: s.has_request ? `${ownLink(s)}${REQUEST_HASH}` : ownLink(s),
  }
}

/**
 * カードを、あなたの番 → 取引中 → 相談中 → 相手を探している、の順に並べる。
 * 同じ商品・同じ探しものが2か所に入っていたら、先に出たほう（あなたの番が最優先）だけを残す。
 */
export function buildCards(a: AgentSummary): AgentCard[] {
  const all = [...a.your_turn.map(turnCard), ...a.trading.map(tradingCard), ...a.negotiating.map(negotiatingCard), ...a.searching.map(searchingCard)]
  const seen = new Set<string>()
  return all.filter((c) => {
    if (seen.has(c.key)) return false
    seen.add(c.key)
    return true
  })
}

/** いちばん上の数字3つ: 確認すること／進行中（相談中＋取引中）／相手を探している */
export function countCards(cards: readonly AgentCard[]): { turn: number; progress: number; searching: number } {
  const n = (g: CardGroup) => cards.filter((c) => c.group === g).length
  return { turn: n('turn'), progress: n('trading') + n('negotiating'), searching: n('searching') }
}

/** バーの1段の見た目: 終わった段・いまの段・これからの段 */
export function stepState(step: number, index: number): 'done' | 'now' | 'todo' {
  return index + 1 < step ? 'done' : index + 1 === step ? 'now' : 'todo'
}
