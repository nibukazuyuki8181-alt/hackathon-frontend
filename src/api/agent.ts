/** エージェントタブ用の API（04_要件一覧/実装指示_1204.md の B）。1回の呼び出しで全部返る */
import { request } from './client'

export type AgentSide = 'buy' | 'sell'

export type NoticeType =
  | 'message'
  | 'agreed'
  | 'sold'
  | 'purchased'
  | 'shipped'
  | 'delivered'
  | 'negotiation_failed'
  | 'expired'
  | 'cancel_requested'
  | 'cancelled'
  | 'request'

/** どの画面を開くかを決めるための ID（ないものは null） */
export type AgentRefs = {
  negotiation_id?: number | null
  order_id?: number | null
  conversation_id?: number | null
  item_id?: number | null
  intent_id?: number | null
}

export type AgentNotice = AgentRefs & { id: number; type: NoticeType | (string & {}); title: string; created_at: string }

export type TurnKind = 'purchase' | 'ship' | 'receive' | 'cancel_respond' | 'set_price' | 'request'

export type AgentTurn = AgentRefs & {
  kind: TurnKind | (string & {})
  side: AgentSide
  title: string
  image_url: string | null
  price: number | null
  deadline: string | null
}

export type AgentNegotiating = AgentRefs & { side: AgentSide; title: string; image_url: string | null; round: number; max_rounds: number }

export type AgentSearching = AgentRefs & { side: AgentSide; title: string; image_url: string | null; has_request: boolean; paused: boolean }

export type AgentSummary = {
  notices: AgentNotice[]
  your_turn: AgentTurn[]
  negotiating: AgentNegotiating[]
  searching: AgentSearching[]
}

export async function getAgent(): Promise<AgentSummary> {
  const r = await request<Partial<AgentSummary> | undefined>('/me/agent')
  // 配列が null で返っても画面が落ちないようにする
  return { notices: r?.notices ?? [], your_turn: r?.your_turn ?? [], negotiating: r?.negotiating ?? [], searching: r?.searching ?? [] }
}
