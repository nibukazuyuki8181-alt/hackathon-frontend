import { describe, expect, it } from 'vitest'
import { mergeMessages, nextCursor } from './chatMessages'

const m = (id: number) => ({ id, body: `m${id}` })

describe('メッセージの取り込み', () => {
  it('新しいものを id の順に足す', () => {
    expect(mergeMessages([m(1), m(2)], [m(3)]).map((x) => x.id)).toEqual([1, 2, 3])
  })
  it('同じ id は1つにする', () => {
    expect(mergeMessages([m(1), m(2)], [m(2), m(3)]).map((x) => x.id)).toEqual([1, 2, 3])
  })
  it('何も増えなければ、同じ配列を返す（描き直さない）', () => {
    const prev = [m(1), m(2)]
    expect(mergeMessages(prev, [])).toBe(prev)
    expect(mergeMessages(prev, [m(2)])).toBe(prev)
  })
  it('自分が送った直後に、それより前の番号の相手の発言が届いても取りこぼさない', () => {
    // 相手の 10 がサーバーに届いたあと、自分が 11 を送った。手元にはまだ 10 がない
    let msgs = [m(9)]
    let cursor = nextCursor(0, msgs)
    msgs = mergeMessages(msgs, [m(11)]) // 送った分は足すが、位置は進めない
    expect(cursor).toBe(9)
    const fetched = [m(10), m(11)] // 「9 より後」を読むと両方返る
    cursor = nextCursor(cursor, fetched)
    msgs = mergeMessages(msgs, fetched)
    expect(msgs.map((x) => x.id)).toEqual([9, 10, 11])
    expect(cursor).toBe(11)
  })
  it('位置は戻らない', () => {
    expect(nextCursor(5, [m(3)])).toBe(5)
    expect(nextCursor(5, [])).toBe(5)
  })
})
