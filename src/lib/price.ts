/** 金額の入力の整形と確かめ（純粋な処理。テストは price.test.ts） */

/** 出品・探しものの金額の下限（バックエンドと同じ） */
export const MIN_PRICE = 300
export const MAX_PRICE = 9_999_999

/** 入力された文字から数字だけを残す（全角の数字は半角に直す。「円」やカンマ、空白は捨てる） */
export function digitsOnly(input: string): string {
  return input.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '')
}

/** 入力欄に出す形（3桁ごとにカンマ）。先頭の 0 は落とす。数字がなければ空 */
export function formatPriceInput(input: string): string {
  const d = digitsOnly(input).replace(/^0+(?=\d)/, '').slice(0, 7)
  return d.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** 入力を数にする。空なら null */
export function parsePrice(input: string): number | null {
  const d = digitsOnly(input)
  return d === '' ? null : Number(d)
}

/** 必須の金額として使えるか（300円以上の整数） */
export function isValidPrice(n: number | null): n is number {
  return n !== null && Number.isInteger(n) && n >= MIN_PRICE && n <= MAX_PRICE
}

/** 販売手数料（切り捨て）と、出品者が受け取れる金額 */
export function payout(price: number, feePercent: number): { fee: number; net: number } {
  const fee = Math.floor((price * feePercent) / 100)
  return { fee, net: price - fee }
}
