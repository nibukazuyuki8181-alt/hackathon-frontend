import type { AgentRefs, AgentSide, AgentTurn } from '../api/agent'

/** 下のタブのうち、探す側・売る側の先頭の画面 */
export const WANTS_TAB = '/wants'
export const SELLS_TAB = '/sells'

/** その側（buy / sell）のタブ。どちらか分からないときは「探す」 */
export function sideTab(side?: AgentSide | (string & {}) | null): string {
  return side === 'sell' ? SELLS_TAB : WANTS_TAB
}

/** 取引・交渉・メッセージでの立場（buyer / seller）から、戻る先のタブを決める。読み込む前は「探す」 */
export function roleTab(role?: 'buyer' | 'seller' | null): string {
  return role === 'seller' ? SELLS_TAB : WANTS_TAB
}

/** 探しものの候補の、購入の確認（交渉の画面）。戻る先（候補の一覧）が分かるように、探しものの ID を付ける */
export const candidateLink = (negotiationId: number, intentId: number) => `/negotiations/${negotiationId}?intent=${intentId}`

/** 候補の購入手続き（支払う金額・お届け先・支払い方法を確かめて購入する画面） */
export const checkoutLink = (negotiationId: number, intentId?: number | null) => `/negotiations/${negotiationId}/checkout${intentId ? `?intent=${intentId}` : ''}`

type Sided = AgentRefs & { side?: AgentSide | (string & {}) | null }

/** お知らせを押したときに開く画面。メッセージは会話、売り切れは探しもの、取引があれば取引、なければ交渉・出品・探しものの順 */
export function noticeLink(n: AgentRefs & { type: string }): string {
  if (n.type === 'message' && n.conversation_id) return `/messages/${n.conversation_id}`
  // 売り切れ: その交渉はもう終わっているので、探しものの候補の一覧（残りの候補）を開く
  if (n.type === 'sold_out' && n.intent_id) return `/intents/${n.intent_id}`
  return refLink(n)
}

/** 「やること」のカードで開く画面 */
export function turnLink(t: Pick<AgentTurn, 'kind'> & Sided): string {
  switch (t.kind) {
    case 'purchase':
      return t.negotiation_id ? `/negotiations/${t.negotiation_id}` : refLink(t)
    case 'rate':
      // 取引の画面を、評価の入力を開いた状態で開く
      return t.order_id ? `/orders/${t.order_id}?rate=1` : refLink(t)
    case 'set_price':
    case 'request':
      return t.item_id ? `/items/${t.item_id}` : refLink(t)
    default:
      return refLink(t)
  }
}

/** 一覧の行（相談中・相手を探している）で開く画面。自分の出品か探しものの詳細。どちらの ID もなければ、その側のタブ */
export function ownLink(r: Sided): string {
  if (r.item_id) return `/items/${r.item_id}`
  if (r.intent_id) return `/intents/${r.intent_id}`
  return sideTab(r.side)
}

function refLink(r: Sided): string {
  if (r.order_id) return `/orders/${r.order_id}`
  if (r.negotiation_id) return `/negotiations/${r.negotiation_id}`
  return ownLink(r)
}
