/**
 * 探しものの「進み具合」（5段のバー: 条件・探す・確かめる・相談・候補）を、GET /me/intents・GET /intents/{id} の返り値から決める。
 * 純粋な処理にして、テストで確かめる（intentProgress.test.ts）。文は画面の側（texts.want.progress）で付ける。
 *
 * 今の API では「探す」と「確かめる」を区別できないので、候補がないあいだは2段目（探す）にまとめる。
 */
import type { AgentSummary } from '../api/agent'
import type { OwnIntent } from '../api/intents'
import { type AgentCard, sideView } from './agentCards'

/** バーの段の数 */
export const STEP_COUNT = 5

/**
 * いまの状態の種類。
 * searching: 条件に合う出品を探している（2段目）/ negotiating: 出品と金額を相談している（4段目）/ matched: 金額がまとまった商品がある（5段目）
 * fulfilled: 購入した（全部埋める）/ paused: 探すのを止めている（バーは出さない）
 */
export type ProgressPhase = 'searching' | 'negotiating' | 'matched' | 'fulfilled' | 'paused'

export type IntentProgress = {
  phase: ProgressPhase
  /** いまの段（1〜5）。止めているときは 0 */
  step: number
  /** その状態の件数（相談中の件数・まとまった件数）。それ以外は 0 */
  count: number
  /** 進行中（閉じていても進む）か。終わった・止めている探しものは false */
  active: boolean
}

/** 段の塗り方: 済んだ段は塗る、いまの段は半分、先の段は空 */
export type StepFill = 'full' | 'half' | 'empty'

type Counts = Pick<OwnIntent, 'status' | 'matched_count' | 'negotiating_count' | 'candidates'>

/** 件数。古いサーバーが matched_count・negotiating_count を返さないときは、candidates から数える */
function counts(it: Counts): { matched: number; negotiating: number } {
  const list = it.candidates ?? []
  const matched = it.matched_count ?? list.filter((c) => c.status === 'matched').length
  const negotiating = it.negotiating_count ?? list.filter((c) => c.status !== 'matched').length
  return { matched, negotiating }
}

export function intentProgress(it: Counts): IntentProgress {
  if (it.status === 'fulfilled') return { phase: 'fulfilled', step: STEP_COUNT, count: 0, active: false }
  if (it.status === 'paused') return { phase: 'paused', step: 0, count: 0, active: false }
  const { matched, negotiating } = counts(it)
  if (matched > 0) return { phase: 'matched', step: 5, count: matched, active: true }
  if (negotiating > 0) return { phase: 'negotiating', step: 4, count: negotiating, active: true }
  return { phase: 'searching', step: 2, count: 0, active: true }
}

/** 段ごとの塗り方（i は 1 から）。購入した探しものは全部塗る */
export function stepFills(p: Pick<IntentProgress, 'phase' | 'step'>): StepFill[] {
  return Array.from({ length: STEP_COUNT }, (_, k) => {
    const n = k + 1
    if (p.phase === 'fulfilled' || n < p.step) return 'full'
    return n === p.step ? 'half' : 'empty'
  })
}

/** 探しものの短い名前（1行のまとめ。なければ文章。長いときは画面の側で1行に切る） */
export const intentTitle = (it: Pick<OwnIntent, 'conditions' | 'original_text'>) => it.conditions?.summary?.trim() || it.original_text

export type IntentRow = { intent: OwnIntent; progress: IntentProgress }

export type WantsView = {
  /** 候補が見つかりました: 金額がまとまった商品がある探しもの（1つの探しものにつき1枚。やることと同じカード） */
  found: AgentCard[]
  /** ほかのやること（受け取り・評価・取り消しへの返事など。探す側だけ） */
  todos: AgentCard[]
  /** 進行中: 相談中・探している探しもの（5分割のバー付き） */
  ongoing: IntentRow[]
  /** 進行中の取引（発送待ちなど。探しものは購入済みなので、バーは出さない） */
  trading: AgentCard[]
  /** 終わった探しもの: 購入した・止めている（やること・取引中に出ているものは除く） */
  ended: IntentRow[]
}

/**
 * 「探す」タブに出すもの。やること・取引中は GET /me/agent、探しものの進み具合は GET /me/intents から作る。
 * 同じ探しものは1か所にだけ出す（候補が見つかった > やること・取引中 > 進行中・終わった）。
 */
export function wantsView(a: AgentSummary, intents: OwnIntent[]): WantsView {
  const view = sideView(a, 'buy')
  const found = view.todos.filter((c) => c.status === 'matched')
  const todos = view.todos.filter((c) => c.status !== 'matched')
  const trading = view.rows.filter((c) => c.group === 'trading')
  const foundKeys = new Set(found.map((c) => c.key))
  const busyKeys = new Set([...todos, ...trading].map((c) => c.key))
  const ongoing: IntentRow[] = []
  const ended: IntentRow[] = []
  for (const intent of intents) {
    const key = `intent:${intent.id}`
    if (foundKeys.has(key)) continue
    const progress = intentProgress(intent)
    if (progress.active) ongoing.push({ intent, progress })
    else if (!busyKeys.has(key)) ended.push({ intent, progress })
  }
  return { found, todos, ongoing, trading, ended }
}
