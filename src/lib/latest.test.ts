import { describe, expect, it } from 'vitest'
import { createLatest } from './latest'

describe('createLatest', () => {
  it('順に着いた結果は、どれも出す', () => {
    const l = createLatest()
    const a = l.begin()
    expect(l.accept(a)).toBe(true)
    const b = l.begin()
    expect(l.accept(b)).toBe(true)
  })

  it('後から始めた読み込みが先に着いたら、遅れて着いた古い結果は捨てる', () => {
    const l = createLatest()
    const old = l.begin() // 定期の読み直し（遅い）
    const fresh = l.begin() // 操作のあとの読み直し（速い）
    expect(l.accept(fresh)).toBe(true)
    expect(l.accept(old)).toBe(false)
    expect(l.current(old)).toBe(false) // 古い読み込みの失敗も出さない
  })

  it('古い読み込みが失敗しても札は進まず、新しい結果は出せる', () => {
    const l = createLatest()
    const a = l.begin()
    const b = l.begin()
    expect(l.current(a)).toBe(true) // a の失敗は出してよい（まだ何も出していない）
    expect(l.accept(b)).toBe(true)
  })

  it('invalidate のあとは、それまでに始めた読み込みの結果をすべて捨て、そのあとに始めたものは出す', () => {
    const l = createLatest()
    const before = l.begin()
    l.invalidate() // 操作の結果で中身を差し替えた
    const after = l.begin()
    expect(l.accept(before)).toBe(false)
    expect(l.current(before)).toBe(false)
    expect(l.accept(after)).toBe(true)
  })
})
