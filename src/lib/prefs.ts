/**
 * この端末だけの設定（表示の言語）。保存できない環境（プライベートブラウズなど）でも既定値で動く。
 * アカウントに結び付く設定（メール通知など）はサーバーに保存する。
 */
export type Prefs = {
  /** 画面の言語。変えたら画面を読み直す（texts/index.ts が起動時に読む） */
  lang: 'ja' | 'en'
}

const KEY = 'wanted.prefs'
const DEFAULTS: Prefs = { lang: 'ja' }

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    const lang = raw ? (JSON.parse(raw) as Partial<Prefs>).lang : undefined
    return lang === 'ja' || lang === 'en' ? { lang } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

let current = load()

/** 画面全体に効く設定を <html> の属性に映す */
export function applyPrefs(p: Prefs = current) {
  document.documentElement.lang = p.lang
}

export function setPrefs(change: Partial<Prefs>) {
  current = { ...current, ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // 保存できなくても、この画面を開いている間は効く
  }
  applyPrefs()
}

export function getPrefs(): Prefs {
  return current
}
