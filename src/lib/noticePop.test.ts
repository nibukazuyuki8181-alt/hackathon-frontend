import { describe, expect, it } from 'vitest'
import { createNoticeTracker } from './noticePop'

describe('createNoticeTracker', () => {
  it('開いた直後に溜まっていた未読では出さない', () => {
    const t = createNoticeTracker()
    expect(t.arrived(1, [10, 11])).toBe(0)
  })

  it('開いている間に新しく届いた未読だけを数える', () => {
    const t = createNoticeTracker()
    t.arrived(1, [10])
    expect(t.arrived(1, [10, 12, 13])).toBe(2)
    expect(t.arrived(1, [10, 12, 13])).toBe(0) // 同じものでは二度出さない
  })

  it('既読になって消えたあと、同じ ID が来ても出さない', () => {
    const t = createNoticeTracker()
    t.arrived(1, [10])
    expect(t.arrived(1, [])).toBe(0)
    expect(t.arrived(1, [10])).toBe(0)
  })

  it('ログインしている人が変わったら、最初からにする', () => {
    const t = createNoticeTracker()
    t.arrived(1, [10])
    expect(t.arrived(2, [20, 21])).toBe(0)
    expect(t.arrived(2, [20, 21, 22])).toBe(1)
  })
})
