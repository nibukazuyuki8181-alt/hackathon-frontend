import { request } from './client'

/** docs/openapi.yaml の Me */
export type Me = {
  id: number
  display_name: string
  email: string
  role: 'user' | 'admin'
  is_demo: boolean
}

export const getMe = (signal?: AbortSignal) => request<Me>('/me', { signal })

/** 初回ログイン時に会員の情報を作る（あれば何もしない） */
export const registerMe = (displayName: string) =>
  request<Me>('/me', { method: 'POST', body: { display_name: displayName } })
