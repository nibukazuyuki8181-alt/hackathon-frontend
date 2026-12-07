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
import { prefetchAgent, takePrefetchedAgent } from '../api/agent'
import { ApiError, errorMessage } from '../api/client'
import { getMe, registerMe, type Me, type Registration } from '../api/me'
import { cachedUid, clearCache, readCache, setCacheOwner, writeCache } from '../lib/cache'
import { AuthContext, type AuthState } from './AuthContext'

/** 前に開いたときの自分の情報（lib/cache.ts）。あれば、ログインの確かめを待たずに使える状態で描き始める */
function cachedStart(): { uid: string; me: Me } | null {
  const uid = cachedUid()
  const me = uid ? readCache<Me>('me', uid) : null
  return uid && me ? { uid, me } : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [start] = useState(cachedStart)
  const [state, setState] = useState<AuthState>(() => (start ? { status: 'ready', me: start.me } : { status: 'loading' }))
  // 残っていた情報で描き始めた人の uid。ログインの確かめで同じ人と分かったら、画面はそのままで裏で読み直す
  const optimistic = useRef(start?.uid ?? null)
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
    writeCache('me', me)
    setState({ status: 'ready', me })
  }, [])

  /** background: 残っていた情報で描いている間の読み直し。サーバーにつながらなくても、残っていた情報のまま使わせる */
  const load = useCallback(
    async (user: User, background = false) => {
      // 画面を出すまでの待ち時間を減らすため、エージェントの状況も同時に読み始める（残っていた情報で描いているときは、外枠がもう読んでいる）
      if (!background) prefetchAgent()
      try {
        await settle(user, await getMe())
      } catch (e) {
        if (background && !(e instanceof ApiError && e.code === 'not_registered')) {
          console.error(e)
          return
        }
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
        const sameAsCached = !!user && optimistic.current === user.uid
        // 1回目の知らせで確かめ終わり（開発中の StrictMode で2回知らせが来ても、同じ人なら裏で読み直すだけ）
        if (!sameAsCached) optimistic.current = null
        // 別の人の情報が残っていたら消す（ログアウトしたときも）
        if (!user || cachedUid() !== user.uid) clearCache()
        setCacheOwner(user?.uid ?? null)
        if (!user) {
          setState({ status: 'signedOut' })
          return
        }
        if (sameAsCached) {
          void load(user, true)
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
    optimistic.current = null
    takePrefetchedAgent()
    clearCache()
    setCacheOwner(null)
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
    writeCache('me', me)
    setState((s) => (s.status === 'ready' ? { ...s, me } : s))
  }, [])

  const value = useMemo(
    () => ({ ...state, login, signup, completeProfile, resendVerification, checkVerified, logout, retry, refresh }),
    [state, login, signup, completeProfile, resendVerification, checkVerified, logout, retry, refresh],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
