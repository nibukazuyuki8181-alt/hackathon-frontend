/** 「探す」「売る」タブ・やることリスト・お知らせ用の API（04_要件一覧/実装指示_1204.md の B）。1回の呼び出しで全部返る */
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
  | 'sold_out'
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

export type AgentNegotiating = AgentRefs & {
  side: AgentSide
  title: string
  image_url: string | null
  round: number
  max_rounds: number
  /** 金額がまとまり、購入を待っている人がいる（出品側だけ true になる）。無ければ false として扱う */
  agreed?: boolean
  /** 金額を相談中の件数（出品側は人数）。古いサーバーは返さない */
  negotiating_count?: number
  /** 金額がまとまっている件数（出品側は人数）。古いサーバーは返さない */
  matched_count?: number
}

/** 相手の番を待っている取引（発送を待つ購入者・受け取りを待つ出品者・取り消しの回答を待つ人） */
export type AgentTrading = AgentRefs & {
  state: 'awaiting_shipment' | 'awaiting_receipt' | 'awaiting_cancel_reply' | (string & {})
  side: AgentSide
  title: string
  image_url: string | null
  price: number
}

export type AgentSearching = AgentRefs & { side: AgentSide; title: string; image_url: string | null; has_request: boolean; paused: boolean }

export type AgentSummary = {
  notices: AgentNotice[]
  your_turn: AgentTurn[]
  negotiating: AgentNegotiating[]
  trading: AgentTrading[]
  searching: AgentSearching[]
}

/**
 * ログインの確かめ（GET /me）と同時に GET /me/agent を読み始めておく（AuthProvider が呼ぶ）。
 * 外枠（AgentProvider）が出たときの最初の1回はこれを使い、GET /me の後にもう一度待たないようにする。
 */
let early: Promise<AgentSummary> | null = null

export function prefetchAgent() {
  early = getAgent()
  // 使われずに失敗しても、画面には出さない（外枠が出たら読み直す）
  early.catch(() => {})
}

/** 先に読み始めた分を1回だけ受け取る（なければ null） */
export function takePrefetchedAgent(): Promise<AgentSummary> | null {
  const p = early
  early = null
  return p
}

export async function getAgent(): Promise<AgentSummary> {
  const r = await request<Partial<AgentSummary> | undefined>('/me/agent')
  // 配列が null で返っても画面が落ちないようにする
  return { notices: r?.notices ?? [], your_turn: r?.your_turn ?? [], negotiating: r?.negotiating ?? [], trading: r?.trading ?? [], searching: r?.searching ?? [] }
}
