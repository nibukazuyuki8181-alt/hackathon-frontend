/**
 * 画面の文言。言い回しの変更はこのファイルだけで済むようにする（UIの原則）。
 * 「AI」「エージェント」という言葉は使わない。
 */
export const texts = {
  serviceName: 'wanted',
  tagline: '出品した商品が、自分で買い手を探して金額を相談します',
  health: {
    checking: 'サーバーに接続しています…',
    ok: 'サーバーに接続できました',
    ng: 'サーバーに接続できませんでした',
  },
} as const
