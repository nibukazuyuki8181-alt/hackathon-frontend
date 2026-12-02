/**
 * バックエンドの呼び出し。URL は環境変数 VITE_API_BASE_URL で切り替える。
 * API の型は、のちにバックエンドの docs/openapi.yaml から自動生成する。
 */
const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '')

export type Health = { status: string }

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch(`${baseUrl}/health`, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as Health
}
