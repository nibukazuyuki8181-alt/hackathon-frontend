import { describe, expect, it } from 'vitest'
import { assistReducer, initialAssist, parseSuggestions, type AssistAction, type AssistState } from './replyAssist'

const run = (s: AssistState, ...actions: AssistAction[]) => actions.reduce(assistReducer, s)
const open = (suggestions = ['はじめまして。よろしくお願いします。', '発送は明日の予定です。']) => run(initialAssist, { type: 'ask' }, { type: 'answered', request: 1, suggestions })

describe('返信の文案の取り出し', () => {
  it('文案を、前後の空白を取って返す', () => {
    expect(parseSuggestions({ suggestions: [' ありがとうございます。 ', '明日発送します。\n届いたらお知らせください。'] })).toEqual(['ありがとうございます。', '明日発送します。\n届いたらお知らせください。'])
  })

  it('3つまでにする', () => {
    expect(parseSuggestions({ suggestions: ['1', '2', '3', '4'] })).toEqual(['1', '2', '3'])
  })

  it('文字でないもの・空の文・同じ文は除く', () => {
    expect(parseSuggestions({ suggestions: ['はい', '', '  ', 3, null, { text: 'x' }, 'はい', ' はい ', 'いいえ'] })).toEqual(['はい', 'いいえ'])
  })

  it('長すぎる文案は、メッセージの上限（1000文字）で切る', () => {
    expect(parseSuggestions({ suggestions: ['あ'.repeat(1200)] })[0]).toHaveLength(1000)
  })

  it('形が違う返事は、文案なしとして扱う', () => {
    for (const raw of [null, undefined, '', 'text', 3, [], {}, { suggestions: null }, { suggestions: 'はい' }, { suggestions: {} }]) expect(parseSuggestions(raw)).toEqual([])
  })
})

describe('文案の表示の状態', () => {
  it('頼む → 考えている → 文案を出す、の順に進む', () => {
    let s = assistReducer(initialAssist, { type: 'ask' })
    expect(s).toMatchObject({ status: 'loading', request: 1, suggestions: [], error: '' })
    s = assistReducer(s, { type: 'answered', request: 1, suggestions: ['はい'] })
    expect(s).toMatchObject({ status: 'open', suggestions: ['はい'] })
  })

  it('考えている間は、重ねて頼まない', () => {
    const s = assistReducer(initialAssist, { type: 'ask' })
    expect(assistReducer(s, { type: 'ask' })).toBe(s)
  })

  it('文案を押すと入力欄に入れる文になる。表示は開いたままで、別の文案に替えられる', () => {
    let s = assistReducer(open(), { type: 'pick', text: '発送は明日の予定です。' })
    expect(s.draft).toEqual({ text: '発送は明日の予定です。', n: 1 })
    expect(s.status).toBe('open')
    s = assistReducer(s, { type: 'pick', text: 'はじめまして。よろしくお願いします。' })
    expect(s.draft).toEqual({ text: 'はじめまして。よろしくお願いします。', n: 2 })
  })

  it('同じ文案をもう一度押しても、入れ直す', () => {
    const s = run(open(), { type: 'pick', text: '発送は明日の予定です。' }, { type: 'pick', text: '発送は明日の予定です。' })
    expect(s.draft.n).toBe(2)
  })

  it('出していない文は入れない', () => {
    const s = open()
    expect(assistReducer(s, { type: 'pick', text: '電話番号を教えてください' })).toBe(s)
    expect(assistReducer(initialAssist, { type: 'pick', text: 'はい' })).toBe(initialAssist)
  })

  it('閉じると文案は消えるが、入力欄に入れた文は残す', () => {
    const s = run(open(), { type: 'pick', text: '発送は明日の予定です。' }, { type: 'close' })
    expect(s).toMatchObject({ status: 'closed', suggestions: [], draft: { text: '発送は明日の予定です。', n: 1 } })
  })

  it('頼み直しても、入力欄は作り直さない（書きかけの文を消さない）', () => {
    const s = run(open(), { type: 'pick', text: '発送は明日の予定です。' }, { type: 'close' }, { type: 'ask' })
    expect(s.draft).toEqual({ text: '', n: 1 })
  })

  it('失敗したら閉じて、理由を出す。もう一度頼むと消える', () => {
    let s = run(initialAssist, { type: 'ask' }, { type: 'failed', request: 1, message: '今日の上限に達しました' })
    expect(s).toMatchObject({ status: 'closed', error: '今日の上限に達しました' })
    s = assistReducer(s, { type: 'ask' })
    expect(s).toMatchObject({ status: 'loading', error: '', request: 2 })
  })

  it('閉じたあとや、頼み直したあとに遅れて届いた返事は捨てる', () => {
    const closed = run(initialAssist, { type: 'ask' }, { type: 'close' })
    expect(assistReducer(closed, { type: 'answered', request: 1, suggestions: ['はい'] })).toBe(closed)
    expect(assistReducer(closed, { type: 'failed', request: 1, message: '失敗' })).toBe(closed)
    const again = assistReducer(closed, { type: 'ask' })
    expect(assistReducer(again, { type: 'answered', request: 1, suggestions: ['古い'] })).toBe(again)
    expect(assistReducer(again, { type: 'answered', request: 2, suggestions: ['新しい'] }).suggestions).toEqual(['新しい'])
  })
})
