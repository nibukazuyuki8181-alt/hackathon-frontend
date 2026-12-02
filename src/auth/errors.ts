import { FirebaseError } from 'firebase/app'
import { ApiError } from '../api/client'
import { texts } from '../texts/ja'

/** ログイン・会員登録のエラーを、画面に出す日本語にする */
export function authErrorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message
  if (e instanceof FirebaseError) {
    switch (e.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return texts.errors.invalidCredential
      case 'auth/email-already-in-use':
        return texts.errors.emailInUse
      case 'auth/weak-password':
        return texts.errors.weakPassword
      case 'auth/invalid-email':
        return texts.errors.invalidEmail
      case 'auth/too-many-requests':
        return texts.errors.tooMany
      case 'auth/network-request-failed':
        return texts.errors.network
    }
  }
  return texts.errors.unknown
}
