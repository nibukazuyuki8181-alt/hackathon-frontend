/**
 * 画面の「読み直し」（下に引っぱって離したとき）。開いている画面の読み込み（useResource）を、ページを読み込み直さずに全部やり直す（12/7）。
 * ページ全体を読み込み直すと、アプリの本体・ログインの確かめ・最初の読み込みを全部やり直すので時間がかかる。中身だけを読み直せば速い。
 */
type Reloader = () => Promise<void>

const reloaders = new Set<Reloader>()

/** useResource が、表示している間だけ登録する。戻り値で登録を外す */
export function registerReloader(fn: Reloader): () => void {
  reloaders.add(fn)
  return () => {
    reloaders.delete(fn)
  }
}

/** 登録されている読み込みを全部やり直し、全部終わったら（失敗も含めて）返る */
export async function refreshAll(): Promise<void> {
  await Promise.allSettled([...reloaders].map((fn) => fn()))
}
