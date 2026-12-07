import { describe, expect, it } from 'vitest'
import { factLines } from './ProductFacts'

describe('factLines', () => {
  it('箇条書きの印を外して、1項目ずつに分ける', () => {
    expect(factLines('・1型センサーのコンパクトカメラ\n・重さは約240g\n\n- F1.8 のレンズ\n1. 2012年発売')).toEqual(['1型センサーのコンパクトカメラ', '重さは約240g', 'F1.8 のレンズ', '2012年発売'])
  })
  it('空なら何もない', () => {
    expect(factLines('')).toEqual([])
    expect(factLines('\n  \n')).toEqual([])
  })
})
