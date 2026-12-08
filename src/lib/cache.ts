/**
 * 前に開いたときの中身（GET /me・/me/agent・/me/intents の返り値）を、この端末に残しておく（12/7）。
 * 開き直したとき・読み込み直したときに、通信を待たずにまずこれで画面を描き、そのあと読み直して差し替える。
 * - 1人分だけ残す。ログインの ID（Firebase の uid）と一緒に保存し、別の人がログインしたら・ログアウトしたら全部消す
 * - トークンは残さない（ログインの状態は Firebase が持つ）
 * - 保存できない環境（プライベートブラウズなど）では、何もしない（いつもどおり通信を待つ）
 */
const KEY = 'wanted.cache'

/** いまログインしている人（AuthProvider が、ログインの状態が分かったときに入れる）。分かるまでは残さない */
let owner: string | null = null

export function setCacheOwner(uid: string | null) {
  owner = uid
}

type Store = { uid: string; entries: Record<string, unknown> }

function load(): Store | null {
  try {
    const raw = localStorage.getItem(KEY)
    const s = raw ? (JSON.parse(raw) as Store) : null
    return s && typeof s.uid === 'string' && s.entries && typeof s.entries === 'object' ? s : null
  } catch {
    return null
  }
}

/** 残っている中身の持ち主（なければ null） */
export function cachedUid(): string | null {
  return load()?.uid ?? null
}

/** 残っている中身を読む。持ち主が uid と違えば（uid を渡したとき）読まない */
export function readCache<T>(key: string, uid?: string): T | null {
  const s = load()
  if (!s || (uid !== undefined && s.uid !== uid)) return null
  return (s.entries[key] as T | undefined) ?? null
}

/** 読めた中身を残す。いまログインしている人の分だけ（別の人の分が混ざらないように） */
export function writeCache(key: string, data: unknown) {
  const uid = owner
  if (!uid) return
  try {
    const s = load()
    const entries = s && s.uid === uid ? s.entries : {}
    localStorage.setItem(KEY, JSON.stringify({ uid, entries: { ...entries, [key]: data } }))
  } catch {
    // 残せなくても、画面はいつもどおり動く
  }
}

/** 1つだけ消す（中身が変わる操作をしたあと。次に開いたとき、古い中身を出さずに読み直す） */
export function dropCache(key: string) {
  try {
    const s = load()
    if (!s || !(key in s.entries)) return
    const { [key]: _dropped, ...entries } = s.entries
    localStorage.setItem(KEY, JSON.stringify({ uid: s.uid, entries }))
  } catch {
    // 消せない環境なら、もともと残っていない
  }
}

/** 全部消す（ログアウト・別の人のログイン） */
export function clearCache() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // 消せない環境なら、もともと残っていない
  }
}
