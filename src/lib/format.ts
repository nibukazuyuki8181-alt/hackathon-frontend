import { locale } from '../texts'

/** 金額を「¥5,000」の形にする */
export const yen = (n: number) => `¥${n.toLocaleString(locale)}`

/** 「12月7日 0:40」の形（期限など） */
export const dateTime = (s: string) => new Date(s).toLocaleString(locale, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** 「12月5日」の形 */
export const dateOnly = (s: string) => new Date(s).toLocaleDateString(locale, { month: 'long', day: 'numeric' })

/** 「0:32」の形（メッセージの時刻。今日でなければ日付も付ける） */
export function chatTime(s: string, now = new Date()): string {
  const d = new Date(s)
  const time = d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
  return d.toDateString() === now.toDateString() ? time : `${d.toLocaleDateString(locale, { month: 'numeric', day: 'numeric' })} ${time}`
}
