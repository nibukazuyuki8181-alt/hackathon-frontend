/**
 * Firebase の初期化。設定値は環境変数（.env.local と Vercel）から読む。
 * これらは画面に組み込んで公開する前提の値で、秘密ではない。
 */
import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, browserSessionPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth'
import { lang } from '../texts'

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})

// getAuth と同じ保存先（ログインの状態は今までどおり残る）。ポップアップでのログインは使わないので、その部品は読み込まない（最初に読むファイルを小さくする）
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] })
// 確認メールやパスワード再設定など、Firebase から送るメールを表示の言語にする
auth.languageCode = lang
