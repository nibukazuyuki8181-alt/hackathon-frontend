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
  /** お知らせのメールの言語 */
  notify_lang: 'ja' | 'en'
  completed_trades: number
  rating_avg: number
  rating_count: number
  /** 本人の情報（本人にだけ返る。取引の相手には見えない） */
  family_name: string
  given_name: string
  family_kana: string
  given_kana: string
  /** YYYY-MM-DD。未登録なら空 */
  birth_date: string
  terms_agreed_at: string | null
}

/** 本人の情報（氏名・フリガナ・生年月日） */
export type Personal = { family_name: string; given_name: string; family_kana: string; given_kana: string; birth_date: string }

/** 会員登録の入力 */
export type Registration = Personal & { display_name: string; agree_terms: boolean; email_notify: boolean }

export const getMe = (signal?: AbortSignal) => request<Me>('/me', { signal })

/** 初回ログイン時に会員の情報を作る（あれば何もしない） */
export const registerMe = (reg: Registration) => request<Me>('/me', { method: 'POST', body: reg })

export const updateMe = (body: { display_name?: string; bio?: string; email_notify?: boolean; notify_lang?: 'ja' | 'en'; personal?: Personal }) =>
  request<Me>('/me', { method: 'PATCH', body })

export function uploadAvatar(file: Blob) {
  const form = new FormData()
  form.append('file', file, 'avatar.jpg')
  return request<Me>('/me/avatar', { method: 'POST', body: form })
}
