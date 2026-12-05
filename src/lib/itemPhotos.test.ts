import { describe, expect, it } from 'vitest'
import type { Attribute } from '../api/items'
import { findAttribute, photoKindFor, resolveConflict, resultKind, roomFor } from './itemPhotos'

const attrs: Attribute[] = [
  { key: 'model', value: 'A1651', verification_status: 'inferred', source: 'photo' },
  { key: 'accessories', value: null, verification_status: 'unknown', source: null },
]
const labels = { model: '型番', accessories: '付属品' }

describe('あとから足す写真', () => {
  it('未確認の項目から、撮る写真の種類を決める', () => {
    expect(photoKindFor(['model', 'max_output_w'])).toBe('label')
    expect(photoKindFor(['pse_mark'])).toBe('label')
    expect(photoKindFor(['accessories'])).toBe('accessory')
    expect(photoKindFor(['damage'])).toBe('damage')
    expect(photoKindFor(['accessories', 'model'])).toBe('label')
    expect(photoKindFor([])).toBe('label')
  })
  it('選べる枚数は、1回8枚まで・合計20枚まで', () => {
    expect(roomFor(1)).toBe(8)
    expect(roomFor(15)).toBe(5)
    expect(roomFor(20)).toBe(0)
    expect(roomFor(25)).toBe(0)
  })
  it('結果の知らせの種類', () => {
    expect(resultKind({ filled: ['model'], conflicts: [], analyzed: true })).toBe('filled')
    expect(resultKind({ filled: [], conflicts: [], analyzed: true })).toBe('nothing')
    expect(resultKind({ filled: [], conflicts: [], analyzed: false })).toBe('notAnalyzed')
  })
  it('項目は、キーでも表示名でも探せる', () => {
    expect(findAttribute('model', attrs, labels)?.key).toBe('model')
    expect(findAttribute('型番', attrs, labels)?.key).toBe('model')
    expect(findAttribute('色', attrs, labels)).toBeUndefined()
  })
  it('食い違いを選んだ値で直すと、その項目だけが「利用者が確かめた値」になる', () => {
    const next = resolveConflict(attrs, 'model', 'A1652')
    expect(next[0]).toEqual({ key: 'model', value: 'A1652', verification_status: 'user_confirmed', source: 'user' })
    expect(next[1]).toBe(attrs[1])
  })
})
