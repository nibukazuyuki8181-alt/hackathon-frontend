import { request } from './client'

/** docs/openapi.yaml の Me */
export type Me = {
  id: number
  display_name: string
  bio: string
  avatar_url: string
  email: string
  role: 'user' | 'admin'
  is_demo: boolean
  /** お知らせをメールでも送るか */
  email_notify: boolean
  completed_trades: number
  rating_avg: number
  rating_count: number
}

export const getMe = (signal?: AbortSignal) => request<Me>('/me', { signal })

/** 初回ログイン時に会員の情報を作る（あれば何もしない） */
export const registerMe = (displayName: string) =>
  request<Me>('/me', { method: 'POST', body: { display_name: displayName } })

export const updateMe = (body: { display_name?: string; bio?: string; email_notify?: boolean }) =>
  request<Me>('/me', { method: 'PATCH', body })

export function uploadAvatar(file: Blob) {
  const form = new FormData()
  form.append('file', file, 'avatar.jpg')
  return request<Me>('/me/avatar', { method: 'POST', body: form })
}
