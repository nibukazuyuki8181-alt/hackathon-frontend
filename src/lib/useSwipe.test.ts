import { describe, expect, it } from 'vitest'
import { swipeDirection } from './useSwipe'

describe('swipeDirection', () => {
  it('横に大きく動いたら、その向き', () => {
    expect(swipeDirection(-90, 10)).toBe('left')
    expect(swipeDirection(90, -10)).toBe('right')
  })
  it('短い動きや、縦のスクロールは数えない', () => {
    expect(swipeDirection(-30, 0)).toBeNull()
    expect(swipeDirection(-80, 70)).toBeNull()
  })
})
