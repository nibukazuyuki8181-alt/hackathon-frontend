/**
 * 同じ中身を何度も読み直すとき（定期の読み直し・引っぱって読み直し・操作のあとの読み直しが重なるとき）、
 * 後から着いた古い結果で、新しい結果を上書きしないための番号札（12/8）。
 * - begin() で読み込みごとに札を出す
 * - 結果が着いたら accept(札) で確かめる。すでにそれより新しい結果を出していれば false（捨てる）
 * - invalidate() は、それまでに出した札をすべて古くする（別の画面に移ったとき・操作の結果で中身を差し替えたとき）
 */
export function createLatest() {
  let issued = 0
  let shown = 0
  return {
    begin(): number {
      return ++issued
    },
    accept(ticket: number): boolean {
      if (ticket <= shown) return false
      shown = ticket
      return true
    },
    /** 失敗を出してよいか（すでに新しい結果を出していれば、古い読み込みの失敗は出さない）。札は進めない */
    current(ticket: number): boolean {
      return ticket > shown
    },
    invalidate() {
      shown = issued
    },
  }
}
