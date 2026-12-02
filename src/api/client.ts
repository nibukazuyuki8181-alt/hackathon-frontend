/**
 * バックエンドの呼び出し。URL は環境変数 VITE_API_BASE_URL で切り替える。
 * ログイン中なら Firebase の IDトークンを Authorization ヘッダーに付ける。
 * API の型は、のちにバックエンドの docs/openapi.yaml から自動生成する。
 */
import { auth } from '../lib/firebase'
import { texts } from '../texts/ja'

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '')

/** バックエンドが返したエラー。message は画面にそのまま出せる日本語 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** JSON にして送る。FormData ならそのまま送る（写真のアップロード） */
  body?: unknown
  signal?: AbortSignal
}

export async function request<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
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
    const data = (await res.json().catch(() => null)) as { code?: string; message?: string } | null
    throw new ApiError(res.status, data?.code ?? 'unknown', data?.message ?? texts.errors.unknown)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
