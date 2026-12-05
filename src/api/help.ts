/** 使い方を AI に聞く API */
import { parseAnswer, type HelpAnswer, type HelpHistory } from '../lib/helpChat'
import { lang, texts } from '../texts'
import { ApiError, request } from './client'

/** 質問を送り、答えを受け取る。history は直近のやりとり（最大6件） */
export async function askHelp(question: string, history: HelpHistory[]): Promise<HelpAnswer> {
  const raw = await request<unknown>('/help/ask', { method: 'POST', body: { question, history, lang } })
  const answer = parseAnswer(raw)
  // 答えの文がない返事は、失敗として扱う
  if (!answer) throw new ApiError(200, 'unknown', texts.errors.unknown)
  return answer
}
