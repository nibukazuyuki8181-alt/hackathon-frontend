import { describe, expect, it } from 'vitest'
import { createLikeStore } from './likeStore'

/** 呼ばれた順を残し、返事を手で返せる API */
function fakeApi() {
  const calls: string[] = []
  const pending: { resolve: () => void; reject: () => void }[] = []
  const call = (name: string) => (id: number) => {
    calls.push(`${name}:${id}`)
    return new Promise<void>((resolve, reject) => pending.push({ resolve, reject: () => reject(new Error('x')) }))
  }
  return { api: { like: call('like'), unlike: call('unlike') }, calls, pending }
}

const flush = () => new Promise((r) => setTimeout(r, 0))

describe('いいね', () => {
  it('押したらすぐ値が変わり、サーバーの値より優先する', async () => {
    const { api, calls, pending } = fakeApi()
    const s = createLikeStore(api)
    expect(s.liked(1, false)).toBe(false)
    const done = s.toggle(1, false)
    expect(s.liked(1, false)).toBe(true)
    // 一覧の読み直しで古い値（false）が来ても、押した値のまま
    expect(s.liked(1, false)).toBe(true)
    await flush()
    expect(calls).toEqual(['like:1'])
    pending[0].resolve()
    expect(await done).toBe(true)
    expect(s.liked(1, false)).toBe(true)
  })

  it('失敗したら押す前の値に戻す', async () => {
    const { api, pending } = fakeApi()
    const s = createLikeStore(api)
    let changes = 0
    s.subscribe(() => changes++)
    const done = s.toggle(2, true)
    expect(s.liked(2, true)).toBe(false)
    await flush()
    pending[0].reject()
    expect(await done).toBe(false)
    expect(s.liked(2, true)).toBe(true)
    expect(changes).toBe(2)
  })

  it('続けて押すと、押した順に1つずつ送る。前の呼び出しが失敗しても、あとの値を残す', async () => {
    const { api, calls, pending } = fakeApi()
    const s = createLikeStore(api)
    const first = s.toggle(3, false)
    const second = s.toggle(3, false)
    expect(s.liked(3, false)).toBe(false)
    await flush()
    // 2つ目は、1つ目の返事を待ってから送る
    expect(calls).toEqual(['like:3'])
    pending[0].reject()
    expect(await first).toBe(false)
    await flush()
    expect(calls).toEqual(['like:3', 'unlike:3'])
    expect(s.liked(3, false)).toBe(false)
    pending[1].resolve()
    expect(await second).toBe(true)
    expect(s.liked(3, true)).toBe(false)
  })

  it('商品ごとに別々に覚える', () => {
    const { api } = fakeApi()
    const s = createLikeStore(api)
    void s.toggle(4, false)
    expect(s.liked(4, false)).toBe(true)
    expect(s.liked(5, false)).toBe(false)
  })
})
