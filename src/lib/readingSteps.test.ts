import { describe, expect, it } from 'vitest'
import { READING_STEPS, readingStep } from './readingSteps'

describe('readingStep', () => {
  it('写真を送っている間は、最初の段階', () => {
    expect(readingStep(true, 99999)).toBe(0)
  })
  it('読み取りが始まったら、受け取りは済みにして商品名から', () => {
    expect(readingStep(false, 0)).toBe(1)
  })
  it('時間に合わせて進み、最後の段階で止まる', () => {
    expect(readingStep(false, 2500)).toBe(2)
    expect(readingStep(false, 6000)).toBe(3)
    expect(readingStep(false, 60000)).toBe(READING_STEPS - 1)
  })
})
