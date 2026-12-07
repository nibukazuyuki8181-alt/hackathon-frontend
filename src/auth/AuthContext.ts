import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'
import type { Me, Registration } from '../api/me'

/**
 * ログインの状態
 * - loading: 確認中
 * - signedOut: ログインしていない
 * - needsProfile: Firebase には登録済みだが、会員の情報の登録（POST /me）が済んでいない
 * - needsVerification: 会員の情報は登録済みだが、メールアドレスの確認（届いたメールのリンク）が済んでいない
 * - ready: 使える（前に開いたときの情報が残っていれば、ログインの確かめを待たずにこの状態で始め、裏で読み直す）
 * - error: サーバーに接続できないなど
 */
export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'needsProfile'; firebaseUser: User }
  | { status: 'needsVerification'; firebaseUser: User }
  | { status: 'ready'; me: Me }
  | { status: 'error'; message: string }

export type AuthActions = {
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, reg: Registration) => Promise<void>
  completeProfile: (reg: Registration) => Promise<void>
  /** 確認メールをもう一度送る */
  resendVerification: () => Promise<void>
  /** 確認が済んだかを確かめる。済んでいれば使える状態にし、true を返す */
  checkVerified: () => Promise<boolean>
  logout: () => Promise<void>
  /** ログイン直後の読み込みに失敗したとき、もう一度読み込む */
  retry: () => void
  /** プロフィールを変えたあと、自分の情報を差し替える */
  refresh: (me: Me) => void
}

export const AuthContext = createContext<(AuthState & AuthActions) | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth は AuthProvider の中で使う')
  return ctx
}

/** ログイン済みの画面で、自分の情報を取り出す */
export function useMe(): Me {
  const a = useAuth()
  if (a.status !== 'ready') throw new Error('ログインしていない')
  return a.me
}
