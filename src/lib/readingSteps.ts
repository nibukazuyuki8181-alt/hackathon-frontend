/**
 * 写真の読み取りを待つ間に、いま何をしているかを順に出す（12/8 案）。
 * サーバーは結果を最後にまとめて返すので、段階は実際の進み具合ではなく、待った時間に合わせて進める。
 * 最後の段階で止まり、読み取りが終わるまで回り続ける。
 */

/** 段階の数（写真を受け取る → 商品名 → 状態と付属品 → 説明文） */
export const READING_STEPS = 4
/** 次の段階へ進む間隔（読み取りの半分は3秒ほどで終わるので、最初は早めに進める） */
const ADVANCE_MS = [0, 2500, 6000]
/** この時間を過ぎたら「いつもより時間がかかっています」を添える */
export const READING_SLOW_MS = 15000

/** いま進めている段階の番号（0 から）。写真を送っている間は 0、読み取りが始まってからは経った時間で進める */
export function readingStep(uploading: boolean, sinceReadMs: number): number {
  if (uploading) return 0
  let step = 1
  for (let i = 1; i < ADVANCE_MS.length; i++) if (sinceReadMs >= ADVANCE_MS[i]) step = i + 1
  return Math.min(step, READING_STEPS - 1)
}
