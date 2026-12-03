import type { Registration } from '../api/me'
import { texts } from '../texts/ja'

const t = texts.register

/** 会員登録の入力の初期値（メールのお知らせは受け取るが既定） */
export const emptyRegistration: Registration = {
  display_name: '',
  family_name: '',
  given_name: '',
  family_kana: '',
  given_kana: '',
  birth_date: '',
  agree_terms: false,
  email_notify: true,
}

const kana = /^[ァ-ヶー・　 ]+$/

/** 入力の誤りを1つ返す（なければ空） */
export function registrationError(r: Registration): string {
  if (!r.display_name.trim()) return t.need.displayName
  if (!r.family_name.trim() || !r.given_name.trim()) return t.need.name
  if (!r.family_kana.trim() || !r.given_kana.trim()) return t.need.kana
  if (!kana.test(r.family_kana.trim()) || !kana.test(r.given_kana.trim())) return t.need.kanaOnly
  if (!r.birth_date) return t.need.birth
  if (!r.agree_terms) return t.need.terms
  return ''
}

