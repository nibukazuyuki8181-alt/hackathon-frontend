/**
 * 探す・売るのいちばん上で、キャラクターがいまの様子をひとこと話す（12/6 案B）。
 * どの文を出すかだけをここで決める（純粋な処理。botLine.test.ts）。文そのものは texts.agent.bot。
 * いちばん急ぐもの（候補がそろった・あなたの番）を先に選ぶ。何もなければ null（何も出さない）。
 */
import type { AgentCard, SideView } from './agentCards'
import type { WantsView } from './intentProgress'

export type BotLine =
  | { kind: 'found'; name: string | null; n: number }
  | { kind: 'buyTurn'; name: string }
  | { kind: 'buyTrading'; name: string }
  | { kind: 'searching'; n: number }
  | { kind: 'sold'; name: string }
  | { kind: 'sellTurn'; name: string }
  | { kind: 'waitingPurchase'; name: string }
  | { kind: 'negotiating'; name: string; n: number }
  | { kind: 'listed'; n: number }
  | { kind: 'turns'; n: number }

/** 文に入れる商品・探しものの名前は、長ければ短く切る */
export function shortName(s: string, max = 18): string {
  const t = s.trim()
  return [...t].length > max ? `${[...t].slice(0, max - 1).join('')}…` : t
}

export function wantsBotLine(v: WantsView): BotLine | null {
  if (v.found.length > 0) {
    const n = v.found.reduce((sum, c) => sum + Math.max(1, c.matchedCount), 0)
    return { kind: 'found', name: v.found.length === 1 ? shortName(v.found[0].title) : null, n }
  }
  if (v.todos.length > 1) return { kind: 'turns', n: v.todos.length }
  if (v.todos.length > 0) return { kind: 'buyTurn', name: shortName(v.todos[0].title) }
  if (v.trading.length > 0) return { kind: 'buyTrading', name: shortName(v.trading[0].title) }
  if (v.ongoing.length > 0) return { kind: 'searching', n: v.ongoing.length }
  return null
}

export function sellBotLine(v: SideView): BotLine | null {
  if (v.todos.length > 1) return { kind: 'turns', n: v.todos.length }
  if (v.todos.length > 0) {
    const t = v.todos[0]
    return { kind: t.turnKind === 'ship' ? 'sold' : 'sellTurn', name: shortName(t.title) }
  }
  const waiting = v.rows.find((c) => c.status === 'waitingPurchase')
  if (waiting) return { kind: 'waitingPurchase', name: shortName(waiting.title) }
  const busiest = v.rows
    .filter((c) => c.status === 'negotiating' && c.negotiatingCount > 0)
    .reduce<AgentCard | null>((best, c) => (!best || c.negotiatingCount > best.negotiatingCount ? c : best), null)
  if (busiest) return { kind: 'negotiating', name: shortName(busiest.title), n: busiest.negotiatingCount }
  const listed = v.rows.filter((c) => c.group !== 'trading').length
  if (listed > 0) return { kind: 'listed', n: listed }
  return null
}
