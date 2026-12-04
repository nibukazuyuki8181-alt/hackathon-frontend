/** 返ってきた本文を JSON として読む。空・JSON でないときは undefined（読めないことを理由に落とさない） */
export function parseBody(text: string): unknown {
  if (text.trim() === '') return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
