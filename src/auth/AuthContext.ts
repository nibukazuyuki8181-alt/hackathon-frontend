import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'
import type { Me } from '../api/me'

/**
 * ログインの状態
 * - loading: 確認中
 * - signedOut: ログインしていない
 * - needsProfile: Firebase には登録済みだが、ニックネームの登録（POST /me）が済んでいない
 * - ready: 使える
 * - error: サーバーに接続できないなど
 */
export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'needsProfile'; firebaseUser: User }
  | { status: 'ready'; firebaseUser: User; me: Me }
  | { status: 'error'; message: string }

export type AuthActions = {
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, displayName: string) => Promise<void>
  completeProfile: (displayName: string) => Promise<void>
  logout: () => Promise<void>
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
