import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { Avatar } from './Avatar'
import { AppHeader } from './ui'

const html = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>)

describe('メッセージの画面の見出し（相手のアイコンと名前）', () => {
  it('アイコンと名前をまとめて1つのリンクにし、プロフィールを開く', () => {
    const out = html(
      <AppHeader title="たなか さん" sub="文庫本セット" back align="start" titleLink={{ to: '/messages/7/partner', label: 'たなかさんのプロフィールを見る', before: <Avatar size={36} name="たなか" /> }} />,
    )
    expect(out).toContain('href="/messages/7/partner"')
    expect(out).toContain('aria-label="たなかさんのプロフィールを見る"')
    expect(out.split('<a ').length - 1).toBe(1)
    // リンクの中に、頭文字のアイコンと名前の両方が入る
    const link = out.slice(out.indexOf('<a '), out.indexOf('</a>'))
    expect(link).toContain('>た</span>')
    expect(link).toContain('たなか さん')
    expect(link).toContain('文庫本セット')
  })
  it('画像があればその画像、titleLink がなければ今までどおりリンクなし', () => {
    expect(html(<Avatar url="https://x/a.jpg" size={36} name="たなか" />)).toContain('src="https://x/a.jpg"')
    expect(html(<AppHeader title="取引" back />)).not.toContain('<a ')
  })
})
