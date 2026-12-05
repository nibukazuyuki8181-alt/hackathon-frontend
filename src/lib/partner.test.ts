import { describe, expect, it } from 'vitest'
import { partnerOf, partnerPath, recentRatings } from './partner'

describe('メッセージの相手の表示', () => {
  it('名前とアイコンをそのまま使う', () => {
    expect(partnerOf({ partner_name: 'たなか', partner_avatar_url: 'https://x/a.jpg' }, '取引の相手')).toEqual({ name: 'たなか', avatarUrl: 'https://x/a.jpg' })
  })
  it('アイコンがまだ返ってこない・空・文字列でないときは、頭文字を出すために undefined', () => {
    expect(partnerOf({ partner_name: 'たなか' }, 'x').avatarUrl).toBeUndefined()
    expect(partnerOf({ partner_name: 'たなか', partner_avatar_url: '' }, 'x').avatarUrl).toBeUndefined()
    expect(partnerOf({ partner_name: 'たなか', partner_avatar_url: null }, 'x').avatarUrl).toBeUndefined()
    expect(partnerOf({ partner_name: 'たなか', partner_avatar_url: 3 }, 'x').avatarUrl).toBeUndefined()
  })
  it('名前が空なら「取引の相手」', () => {
    expect(partnerOf({ partner_name: '  ' }, '取引の相手').name).toBe('取引の相手')
    expect(partnerOf({}, '取引の相手').name).toBe('取引の相手')
  })
  it('プロフィールのページは、メッセージの下', () => {
    expect(partnerPath(7)).toBe('/messages/7/partner')
  })
  it('最近の評価は先頭の5件まで。無ければ空', () => {
    expect(recentRatings([1, 2, 3, 4, 5, 6, 7])).toEqual([1, 2, 3, 4, 5])
    expect(recentRatings(null)).toEqual([])
    expect(recentRatings(undefined)).toEqual([])
  })
})
