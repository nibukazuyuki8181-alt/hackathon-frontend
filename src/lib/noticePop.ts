/**
 * 右上のベルから「新しいお知らせ N件」の吹き出しを出すかを決める（12/8 案C）。
 * 開いている間に新しく届いた未読だけを数える。開いた直後（最初に読めたとき）にもう溜まっていた未読では出さない。
 * 一度見た未読の ID は覚えておき、タブを移って右上のアイコンが作り直されても、同じお知らせで二度出さない。
 * ログインしている人が変わったら、覚えたものを捨てて最初からにする。
 */
export function createNoticeTracker() {
  let owner: number | null = null
  let seen = new Set<number>()
  return {
    /** 未読の ID の一覧を受け取り、新しく届いた件数を返す（最初の1回と、人が変わった最初の1回は 0） */
    arrived(userId: number, unreadIds: number[]): number {
      if (owner !== userId) {
        owner = userId
        seen = new Set(unreadIds)
        return 0
      }
      let n = 0
      for (const id of unreadIds) {
        if (!seen.has(id)) {
          seen.add(id)
          n++
        }
      }
      return n
    },
  }
}

/** アプリ全体で1つ（右上のアイコンはタブごとに作り直されるため） */
export const noticeTracker = createNoticeTracker()
