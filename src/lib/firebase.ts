/**
 * Firebase の初期化。設定値は環境変数（.env.local と Vercel）から読む。
 * これらは画面に組み込んで公開する前提の値で、秘密ではない。
 */
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { lang } from '../texts'

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})

export const auth = getAuth(app)
// 確認メールやパスワード再設定など、Firebase から送るメールを表示の言語にする
auth.languageCode = lang
