import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { ApiError, errorMessage } from '../api/client'
import { getMe, registerMe, type Me, type Registration } from '../api/me'
import { AuthContext, type AuthState } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  // 会員登録の途中で入力された情報。Firebase への登録が済んだら POST /me に使う
  const pending = useRef<Registration | null>(null)

  /** 会員の情報がそろったあと、メールの確認が済んでいれば使える状態にする */
  const settle = useCallback(async (user: User, me: Me) => {
    if (!user.emailVerified) {
      setState({ status: 'needsVerification', firebaseUser: user })
      return
    }
    // 確認の直後は、手元のトークンに確認済みの印がまだないことがあるので、取り直す
    const token = await user.getIdTokenResult()
    if (token.claims.email_verified !== true) await user.getIdToken(true)
    setState({ status: 'ready', firebaseUser: user, me })
  }, [])

  const load = useCallback(
    async (user: User) => {
      try {
        await settle(user, await getMe())
      } catch (e) {
        if (e instanceof ApiError && e.code === 'not_registered') {
          const reg = pending.current
          if (reg) {
            pending.current = null
            try {
              await settle(user, await registerMe(reg))
              return
            } catch (e2) {
              console.error(e2)
            }
          }
          setState({ status: 'needsProfile', firebaseUser: user })
          return
        }
        setState({ status: 'error', message: errorMessage(e) })
      }
    },
    [settle],
  )

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (!user) {
          setState({ status: 'signedOut' })
          return
        }
        setState({ status: 'loading' })
        void load(user)
      }),
    [load],
  )

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signup = useCallback(async (email: string, password: string, reg: Registration) => {
    pending.current = reg
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await sendEmailVerification(cred.user)
    } catch (e) {
      pending.current = null
      throw e
    }
  }, [])

  const completeProfile = useCallback(
    async (reg: Registration) => {
      const user = auth.currentUser
      if (!user) return
      await settle(user, await registerMe(reg))
    },
    [settle],
  )

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser)
  }, [])

  const checkVerified = useCallback(async () => {
    const user = auth.currentUser
    if (!user) return false
    await user.reload()
    if (!user.emailVerified) return false
    await user.getIdToken(true)
    await load(user)
    return true
  }, [load])

  const logout = useCallback(async () => {
    await signOut(auth)
  }, [])

  const retry = useCallback(() => {
    const user = auth.currentUser
    if (!user) {
      setState({ status: 'signedOut' })
      return
    }
    setState({ status: 'loading' })
    void load(user)
  }, [load])

  const refresh = useCallback((me: Me) => {
    setState((s) => (s.status === 'ready' ? { ...s, me } : s))
  }, [])

  const value = useMemo(
    () => ({ ...state, login, signup, completeProfile, resendVerification, checkVerified, logout, retry, refresh }),
    [state, login, signup, completeProfile, resendVerification, checkVerified, logout, retry, refresh],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
