import { describe, expect, it } from 'vitest'
import { parseBody } from './body'

describe('parseBody', () => {
  it('JSON を読む', () => {
    expect(parseBody('{"order_id":12}')).toEqual({ order_id: 12 })
  })
  it('空の本文は undefined（SyntaxError にしない）', () => {
    expect(parseBody('')).toBeUndefined()
    expect(parseBody('  \n')).toBeUndefined()
  })
  it('JSON でない本文も undefined', () => {
    expect(parseBody('<html>502</html>')).toBeUndefined()
  })
})
