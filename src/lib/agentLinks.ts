import type { AgentRefs, AgentTurn } from '../api/agent'

/** お知らせを押したときに開く画面。メッセージは会話、取引があれば取引、なければ交渉・出品・探しものの順 */
export function noticeLink(n: AgentRefs & { type: string }): string {
  if (n.type === 'message' && n.conversation_id) return `/messages/${n.conversation_id}`
  return refLink(n)
}

/** 「あなたの番」のカードのボタンで開く画面 */
export function turnLink(t: Pick<AgentTurn, 'kind'> & AgentRefs): string {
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

/** 一覧の行（相談中・相手を探している）で開く画面。自分の出品か探しものの詳細 */
export function ownLink(r: AgentRefs): string {
  if (r.item_id) return `/items/${r.item_id}`
  if (r.intent_id) return `/intents/${r.intent_id}`
  return '/agent'
}

function refLink(r: AgentRefs): string {
  if (r.order_id) return `/orders/${r.order_id}`
  if (r.negotiation_id) return `/negotiations/${r.negotiation_id}`
  return ownLink(r)
}
