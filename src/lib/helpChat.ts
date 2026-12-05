/** 「使い方を聞く」の対話の処理（純粋な処理。テストは helpChat.test.ts） */

/** 質問の長さの上限（文字） */
export const QUESTION_MAX = 300
/** API に渡す、直近のやりとりの数 */
export const HISTORY_MAX = 6
/** 答えの下に出すリンクの数 */
export const LINKS_MAX = 2

export type HelpLink = { label: string; path: string }
export type HelpMessage = { role: 'user' | 'assistant'; text: string; links?: HelpLink[] }
export type HelpHistory = { role: 'user' | 'assistant'; text: string }
export type HelpAnswer = { answer: string; known: boolean; links: HelpLink[] }

/** API に渡す履歴。直近の6件だけを、role と text だけにして返す */
export function recentHistory(messages: readonly HelpMessage[], max = HISTORY_MAX): HelpHistory[] {
  if (max <= 0) return []
  return messages.slice(-max).map((m) => ({ role: m.role, text: m.text }))
}

/**
 * アプリの中のパスかどうか。`/` で始まるものだけを通す。
 * `//example.com` や `/\example.com`（ブラウザが外のサイトとして開く）、空白や制御文字を含むものは通さない。
 */
export function isAppPath(path: unknown): path is string {
  if (typeof path !== 'string' || !path.startsWith('/')) return false
  if (path.startsWith('//') || path.includes('\\')) return false
  // eslint-disable-next-line no-control-regex
  return !/[\s\u0000-\u001f\u007f]/.test(path)
}

/** 答えに付いてきたリンクのうち、出してよいものだけを返す（アプリの中のパスで、名前があるもの。最大2件） */
export function safeLinks(links: unknown): HelpLink[] {
  if (!Array.isArray(links)) return []
  const out: HelpLink[] = []
  for (const l of links as unknown[]) {
    if (out.length >= LINKS_MAX) break
    if (typeof l !== 'object' || l === null) continue
    const { label, path } = l as { label?: unknown; path?: unknown }
    if (typeof label !== 'string' || !label.trim() || !isAppPath(path)) continue
    if (out.some((x) => x.path === path)) continue
    out.push({ label: label.trim(), path })
  }
  return out
}

/** サーバーの返事を、画面で使う形にする。答えの文がなければ null */
export function parseAnswer(raw: unknown): HelpAnswer | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as { answer?: unknown; known?: unknown; links?: unknown }
  if (typeof r.answer !== 'string' || !r.answer.trim()) return null
  return { answer: r.answer.trim(), known: r.known !== false, links: safeLinks(r.links) }
}
