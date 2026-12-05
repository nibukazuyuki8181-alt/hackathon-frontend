import { describe, expect, it } from 'vitest'
import { isAppPath, parseAnswer, recentHistory, safeLinks, type HelpMessage } from './helpChat'

const talk = (n: number): HelpMessage[] =>
  Array.from({ length: n }, (_, i) => ({ role: i % 2 === 0 ? 'user' : 'assistant', text: `m${i + 1}` }) as HelpMessage)

describe('API に渡す履歴', () => {
  it('やりとりがなければ空', () => {
    expect(recentHistory([])).toEqual([])
  })
  it('6件までは、そのまま渡す', () => {
    expect(recentHistory(talk(4)).map((m) => m.text)).toEqual(['m1', 'm2', 'm3', 'm4'])
    expect(recentHistory(talk(6))).toHaveLength(6)
  })
  it('6件を超えたら、直近の6件だけを順番どおりに渡す', () => {
    expect(recentHistory(talk(10)).map((m) => m.text)).toEqual(['m5', 'm6', 'm7', 'm8', 'm9', 'm10'])
  })
  it('role と text だけを渡す（リンクは渡さない）', () => {
    const messages: HelpMessage[] = [
      { role: 'user', text: 'どうやって売るの？' },
      { role: 'assistant', text: '写真を送ります。', links: [{ label: '使い方', path: '/guide' }] },
    ]
    expect(recentHistory(messages)).toEqual([
      { role: 'user', text: 'どうやって売るの？' },
      { role: 'assistant', text: '写真を送ります。' },
    ])
  })
  it('元の配列を変えない', () => {
    const messages = talk(8)
    recentHistory(messages)
    expect(messages).toHaveLength(8)
  })
})

describe('リンクのパスの検査', () => {
  it('/ で始まるアプリの中のパスは通す', () => {
    expect(isAppPath('/guide')).toBe(true)
    expect(isAppPath('/help/safety')).toBe(true)
    expect(isAppPath('/')).toBe(true)
    expect(isAppPath('/guide?x=1#sec-2')).toBe(true)
  })
  it('外のサイトになるものは通さない', () => {
    expect(isAppPath('https://example.com/guide')).toBe(false)
    expect(isAppPath('//example.com')).toBe(false)
    expect(isAppPath('/\\example.com')).toBe(false)
    expect(isAppPath('javascript:alert(1)')).toBe(false)
    expect(isAppPath('mailto:a@example.com')).toBe(false)
  })
  it('/ で始まらないもの、空白や改行を含むもの、文字列でないものは通さない', () => {
    expect(isAppPath('guide')).toBe(false)
    expect(isAppPath('')).toBe(false)
    expect(isAppPath(' /guide')).toBe(false)
    expect(isAppPath('/gui de')).toBe(false)
    expect(isAppPath('/guide\n')).toBe(false)
    expect(isAppPath(null)).toBe(false)
    expect(isAppPath(1)).toBe(false)
  })
})

describe('答えのリンク', () => {
  it('出してよいものだけを残す', () => {
    expect(
      safeLinks([
        { label: '使い方', path: '/guide' },
        { label: '外', path: 'https://example.com' },
        { label: '安全', path: '/help/safety' },
      ]),
    ).toEqual([
      { label: '使い方', path: '/guide' },
      { label: '安全', path: '/help/safety' },
    ])
  })
  it('2件までにする', () => {
    const links = [
      { label: 'a', path: '/a' },
      { label: 'b', path: '/b' },
      { label: 'c', path: '/c' },
    ]
    expect(safeLinks(links).map((l) => l.path)).toEqual(['/a', '/b'])
  })
  it('名前がないもの、形が違うもの、同じ行き先の重なりは出さない', () => {
    expect(safeLinks([{ label: ' ', path: '/guide' }, { path: '/help' }, null, 'x', { label: 'a', path: '/a' }, { label: 'a2', path: '/a' }])).toEqual([
      { label: 'a', path: '/a' },
    ])
  })
  it('配列でなければ空', () => {
    expect(safeLinks(undefined)).toEqual([])
    expect(safeLinks(null)).toEqual([])
    expect(safeLinks({ label: 'a', path: '/a' })).toEqual([])
  })
})

describe('サーバーの返事', () => {
  it('答え・分かったかどうか・リンクを取り出す', () => {
    expect(parseAnswer({ answer: '写真を送ります。\n次に値段を決めます。', known: true, links: [{ label: '使い方', path: '/guide' }] })).toEqual({
      answer: '写真を送ります。\n次に値段を決めます。',
      known: true,
      links: [{ label: '使い方', path: '/guide' }],
    })
  })
  it('分からなかったときも、答えの文をそのまま返す', () => {
    expect(parseAnswer({ answer: '分かりません。', known: false, links: [] })).toEqual({ answer: '分かりません。', known: false, links: [] })
  })
  it('links がなくても落ちない', () => {
    expect(parseAnswer({ answer: 'はい', known: true })?.links).toEqual([])
    expect(parseAnswer({ answer: 'はい', known: true, links: null })?.links).toEqual([])
  })
  it('答えの文がなければ null', () => {
    expect(parseAnswer(undefined)).toBeNull()
    expect(parseAnswer({})).toBeNull()
    expect(parseAnswer({ answer: '  ' })).toBeNull()
    expect(parseAnswer({ answer: 1 })).toBeNull()
  })
})
