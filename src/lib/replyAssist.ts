/** 返信アシスト（AI が返信の文案を出す）の処理（純粋な処理。テストは replyAssist.test.ts） */

/** 出す文案の数の上限 */
export const SUGGESTIONS_MAX = 3
/** メッセージの長さの上限（文字）。これより長い文案は切る */
export const MESSAGE_MAX = 1000

/**
 * サーバーの返事から、出してよい文案だけを取り出す。
 * 文字でないもの・空の文・同じ文は除き、3つまでにする。文案がなければ空の配列。
 */
export function parseSuggestions(raw: unknown, max = SUGGESTIONS_MAX): string[] {
  if (typeof raw !== 'object' || raw === null) return []
  const list = (raw as { suggestions?: unknown }).suggestions
  if (!Array.isArray(list)) return []
  const out: string[] = []
  for (const s of list as unknown[]) {
    if (out.length >= max) break
    if (typeof s !== 'string') continue
    const text = [...s.trim()].slice(0, MESSAGE_MAX).join('')
    if (!text || out.includes(text)) continue
    out.push(text)
  }
  return out
}

/**
 * 文案の表示の状態。
 * closed: 出していない（「返信アシスト」のボタンだけ）/ loading: 考えている / open: 文案を出している
 */
export type AssistState = {
  status: 'closed' | 'loading' | 'open'
  suggestions: string[]
  error: string
  /** 何回目の依頼か。閉じたあとに遅れて届いた返事を捨てるために使う */
  request: number
  /** 入力欄に入れる文と、入れた回数（同じ文案をもう一度押しても入れ直せるようにする） */
  draft: { text: string; n: number }
}

export type AssistAction =
  | { type: 'ask' }
  | { type: 'answered'; request: number; suggestions: string[] }
  | { type: 'failed'; request: number; message: string }
  | { type: 'pick'; text: string }
  | { type: 'close' }

export const initialAssist: AssistState = { status: 'closed', suggestions: [], error: '', request: 0, draft: { text: '', n: 0 } }

export function assistReducer(s: AssistState, a: AssistAction): AssistState {
  switch (a.type) {
    case 'ask':
      // 考えている間は、重ねて頼まない
      if (s.status === 'loading') return s
      // 前に入れた文案の印は消す（n は変えないので、入力欄の文はそのまま）
      return { ...s, status: 'loading', suggestions: [], error: '', request: s.request + 1, draft: { ...s.draft, text: '' } }
    case 'answered':
      if (s.status !== 'loading' || a.request !== s.request) return s
      return { ...s, status: 'open', suggestions: a.suggestions }
    case 'failed':
      if (s.status !== 'loading' || a.request !== s.request) return s
      return { ...s, status: 'closed', error: a.message }
    case 'pick':
      // 入力欄の文は、押した文案に置き換える（自動では送らない）
      if (s.status !== 'open' || !s.suggestions.includes(a.text)) return s
      return { ...s, draft: { text: a.text, n: s.draft.n + 1 } }
    case 'close':
      // 入力欄に入れた文はそのまま残す
      return { ...s, status: 'closed', suggestions: [], error: '' }
  }
}
