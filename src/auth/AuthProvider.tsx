import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { ApiError } from '../api/client'
import { getMe, registerMe, type Me } from '../api/me'
import { AuthContext, type AuthState } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  // 会員登録の途中で入力されたニックネーム。Firebase への登録が済んだら POST /me に使う
  const pendingName = useRef<string | null>(null)

  const load = useCallback(async (user: User) => {
    try {
      const me = await getMe()
      setState({ status: 'ready', firebaseUser: user, me })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'not_registered') {
        const name = pendingName.current
        if (name) {
          pendingName.current = null
          try {
            const me = await registerMe(name)
            setState({ status: 'ready', firebaseUser: user, me })
            return
          } catch (e2) {
            console.error(e2)
          }
        }
        setState({ status: 'needsProfile', firebaseUser: user })
        return
      }
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }, [])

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

  const signup = useCallback(async (email: string, password: string, displayName: string) => {
    pendingName.current = displayName
    try {
      await createUserWithEmailAndPassword(auth, email, password)
    } catch (e) {
      pendingName.current = null
      throw e
    }
  }, [])

  const completeProfile = useCallback(async (displayName: string) => {
    const user = auth.currentUser
    if (!user) return
    const me = await registerMe(displayName)
    setState({ status: 'ready', firebaseUser: user, me })
  }, [])

  const logout = useCallback(async () => {
    await signOut(auth)
  }, [])

  const refresh = useCallback((me: Me) => {
    setState((s) => (s.status === 'ready' ? { ...s, me } : s))
  }, [])

  const value = useMemo(
    () => ({ ...state, login, signup, completeProfile, logout, refresh }),
    [state, login, signup, completeProfile, logout, refresh],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
