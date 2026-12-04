import { describe, expect, it } from 'vitest'
import { digitsOnly, formatPriceInput, isValidPrice, parsePrice, payout } from './price'

describe('金額の入力の整形', () => {
  it('数字だけを残す（全角・カンマ・円・空白）', () => {
    expect(digitsOnly('５，０００円')).toBe('5000')
    expect(digitsOnly(' 1,234 ')).toBe('1234')
    expect(digitsOnly('abc')).toBe('')
  })
  it('3桁ごとにカンマを入れる', () => {
    expect(formatPriceInput('5000')).toBe('5,000')
    expect(formatPriceInput('1234567')).toBe('1,234,567')
    expect(formatPriceInput('300')).toBe('300')
    expect(formatPriceInput('')).toBe('')
  })
  it('先頭の 0 を落とし、7桁までにする', () => {
    expect(formatPriceInput('0500')).toBe('500')
    expect(formatPriceInput('0')).toBe('0')
    expect(formatPriceInput('123456789')).toBe('1,234,567')
  })
  it('数にする。空なら null', () => {
    expect(parsePrice('18,000')).toBe(18000)
    expect(parsePrice('')).toBeNull()
    expect(parsePrice('円')).toBeNull()
  })
  it('300円以上だけ使える', () => {
    expect(isValidPrice(null)).toBe(false)
    expect(isValidPrice(299)).toBe(false)
    expect(isValidPrice(300)).toBe(true)
    expect(isValidPrice(9_999_999)).toBe(true)
    expect(isValidPrice(10_000_000)).toBe(false)
  })
  it('販売手数料は切り捨て、受け取れる金額は残り', () => {
    expect(payout(5000, 5)).toEqual({ fee: 250, net: 4750 })
    expect(payout(333, 5)).toEqual({ fee: 16, net: 317 })
  })
})
