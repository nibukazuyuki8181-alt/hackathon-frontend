/** ホームで選んだ写真を、出品の対話の画面へ渡す（File は URL や履歴に入れられないので、ここに一時的に置く） */
let pending: File[] = []

export function handOffFiles(files: File[]) {
  pending = files
}

/** 置いてあった写真を受け取る（1回だけ） */
export function takeFiles(): File[] {
  const f = pending
  pending = []
  return f
}
