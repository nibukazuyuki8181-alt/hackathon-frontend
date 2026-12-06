/**
 * 金額がまとまった候補を、この端末で開いたことがあるか（探すタブの「NEW」の印）。
 * 交渉の ID ごとに1つのキーで、この端末の localStorage に残す（アカウントには結び付けない）。
 * 保存できない環境（プライベートブラウズなど）では、ずっと「NEW」のままにならないよう、開いたことにする。
 */
const key = (negotiationId: number) => `wanted.seenCandidate.${negotiationId}`

export function isCandidateSeen(negotiationId: number): boolean {
  try {
    return localStorage.getItem(key(negotiationId)) === '1'
  } catch {
    return true
  }
}

/** 候補（商品の詳細）を開いたときに呼ぶ */
export function markCandidateSeen(negotiationId: number): void {
  try {
    localStorage.setItem(key(negotiationId), '1')
  } catch {
    // 保存できなくても、画面はそのまま動く
  }
}
