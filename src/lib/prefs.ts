/**
 * この端末だけの設定（表示の言語・画面の色）。保存できない環境（プライベートブラウズなど）でも既定値で動く。
 * アカウントに結び付く設定（メール通知など）はサーバーに保存する。
 */
export type Theme = 'dark' | 'light' | 'system'

export type Prefs = {
  /** 画面の言語。変えたら画面を読み直す（texts/index.ts が起動時に読む） */
  lang: 'ja' | 'en'
  /** 画面の色。ダーク・白・端末の設定に合わせる。変えるとその場で切り替わる（読み直さない） */
  theme: Theme
}

const KEY = 'wanted.prefs'
const DEFAULTS: Prefs = { lang: 'ja', theme: 'dark' }

const THEMES: readonly Theme[] = ['dark', 'light', 'system']

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    const saved = raw ? (JSON.parse(raw) as Partial<Prefs>) : {}
    return {
      lang: saved.lang === 'ja' || saved.lang === 'en' ? saved.lang : DEFAULTS.lang,
      theme: saved.theme && THEMES.includes(saved.theme) ? saved.theme : DEFAULTS.theme,
    }
  } catch {
    return DEFAULTS
  }
}

let current = load()

const darkQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null

/** 「端末の設定に合わせる」を、いまの端末の設定でダークか白に決める */
export function resolvedTheme(t: Theme = current.theme): 'dark' | 'light' {
  if (t !== 'system') return t
  return darkQuery && !darkQuery.matches ? 'light' : 'dark'
}

/** ブラウザの上のバー（スマホ）の色。tokens.css の --color-bg と同じ値 */
const BAR_COLOR = { dark: '#222222', light: '#ffffff' } as const

/** 画面全体に効く設定を <html> の属性に映す（index.html の先頭の script も、同じ決まりで data-theme を先に付けている） */
export function applyPrefs(p: Prefs = current) {
  const root = document.documentElement
  root.lang = p.lang
  const theme = resolvedTheme(p.theme)
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme])
}

// 「端末の設定に合わせる」のときは、端末の設定が変わったらその場で追う
darkQuery?.addEventListener?.('change', () => {
  if (current.theme === 'system') applyPrefs()
})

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
