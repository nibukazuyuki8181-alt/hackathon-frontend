import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** バックエンドの接続先（VITE_API_BASE_URL）へ、画面のファイルを読んでいる間に先につないでおく（ログイン直後の GET /me を早く始める） */
function preconnectApi(apiBase: string | undefined): Plugin {
  return {
    name: 'preconnect-api',
    transformIndexHtml() {
      let origin = ''
      try {
        origin = apiBase ? new URL(apiBase).origin : ''
      } catch {
        // 読めない値なら足さない
      }
      return origin ? [{ tag: 'link', attrs: { rel: 'preconnect', href: origin, crossorigin: '' }, injectTo: 'head' }] : []
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), preconnectApi(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL)],
  build: {
    rolldownOptions: {
      output: {
        // 最初に読むファイルの分け方: 外部のライブラリ（React・Firebase など。アプリを直しても変わらないので、ブラウザに残りやすい）と、
        // 2つ以上の画面で使う部品をそれぞれ1つにまとめる（細かいファイルがたくさんできて、読みに行く回数が増えないように）
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules/ },
            { name: 'shared', test: /\/src\//, minShareCount: 2 },
          ],
        },
      },
    },
  },
}))
