/**
 * 画面の文言の入口。表示の言語は、環境設定で選んだもの（端末に保存）。
 * 言語を切り替えたときは画面を読み直すので、ここでは起動時に一度だけ選ぶ。
 * 英語の文言は、英語を選んだときだけ別のファイルから読む（日本語で使う人が、最初に読むファイルを小さくする）。
 */
import { ja } from './ja'
import type { Lang } from './types'

function initialLang(): Lang {
  try {
    const raw = localStorage.getItem('wanted.prefs')
    const lang = raw ? (JSON.parse(raw) as { lang?: string }).lang : undefined
    if (lang === 'ja' || lang === 'en') return lang
  } catch {
    // 読めなければ既定の言語
  }
  return 'ja'
}

export const lang: Lang = initialLang()
/** 日付や数の書き方 */
export const locale = lang === 'en' ? 'en-US' : 'ja-JP'
// en は ja と同じ形（文字列の中身だけ違う）なので、使う側には ja の型で見せる
export const texts = (lang === 'en' ? (await import('./en')).en : ja) as typeof ja
export type { Lang } from './types'
