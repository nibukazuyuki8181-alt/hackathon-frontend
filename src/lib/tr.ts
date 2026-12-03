import { lang } from '../texts'
import { serverEn } from '../texts/serverEn'

/** サーバーが返す決まった日本語を、表示の言語にする（英語の訳がなければそのまま） */
export const tr = (s: string): string => (lang === 'en' ? (serverEn[s] ?? s.replace(/・・・・/g, '•••• ')) : s)

/** カテゴリの道筋（「本・音楽・映像 > 本 > 小説」や「本 ／ 小説」）を、段ごとに訳す */
export const trPath = (s: string): string => (lang === 'en' ? s.replace(/[^>／]+/g, (seg) => seg.replace(/\S.*\S|\S/, (w) => tr(w))) : s)
