/** 金額を「¥5,000」の形にする */
export const yen = (n: number) => `¥${n.toLocaleString('ja-JP')}`
