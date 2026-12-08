/**
 * バックエンドの呼び出し。URL は環境変数 VITE_API_BASE_URL で切り替える。
 * ログイン中なら Firebase の IDトークンを Authorization ヘッダーに付ける。
 * API の型は、バックエンドの docs/openapi.yaml に合わせて src/api/ の各ファイルに書いている。
 */
import { dropCache } from '../lib/cache'
import { auth } from '../lib/firebase'
import { lang, texts } from '../texts'
import { apiErrorsEn } from '../texts/apiErrors'
import { parseBody } from './body'

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '')

/** バックエンドが返したエラー。message は画面にそのまま出せる文（表示の言語に合わせる） */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  /** エラーの本文（code と message のほかに付いてくるもの。出品できない理由など） */
  readonly data: Record<string, unknown>

  constructor(status: number, code: string, message: string, data: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.data = data
  }
}

/** 探すタブの中身（GET /me/intents）を変える操作の URL */
const STALES_INTENTS = /^\/(intents|negotiations|orders)(\/|$)/

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** JSON にして送る。FormData ならそのまま送る（写真のアップロード） */
  body?: unknown
  signal?: AbortSignal
}

export async function request<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  // 開いた直後は、ログインの状態を端末から読み戻すまで待つ（前の情報で先に画面を描いたときも、トークンを付けて送る）
  await auth.authStateReady()
  const token = await auth.currentUser?.getIdToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new ApiError(0, 'network', texts.errors.network)
  }

  if (!res.ok) {
    const data = parseBody(await res.text().catch(() => '')) as { code?: string; message?: string } | null
    const code = data?.code ?? 'unknown'
    // サーバーの文は日本語なので、英語のときは code から英語の文を引く
    const message = lang === 'en' ? (apiErrorsEn[code] ?? texts.errors.unknown) : (data?.message ?? texts.errors.unknown)
    throw new ApiError(res.status, code, message, data ?? {})
  }
  // 探しもの・交渉・取引を変えたら、端末に残した探すタブの中身は古くなるので消す（購入・見送りのあと、買った候補が一瞬残らないように）
  if (method !== 'GET' && STALES_INTENTS.test(path)) dropCache('intents')
  // 本文が空の成功（204 や、本文なしの 200）は undefined にする
  return parseBody(await res.text()) as T
}

/** 画面に出すエラーの文。ApiError ならその文、ほかは汎用の文 */
export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : texts.errors.unknown
}
