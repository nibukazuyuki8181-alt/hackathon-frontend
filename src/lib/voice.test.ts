import { describe, expect, it } from 'vitest'
import { appendTranscript, baseMimeType, formatElapsed, micErrorKind, pickMimeType, voiceFileName, voiceSupported } from './voice'

describe('音声入力', () => {
  it('録音の形式は、mp4 → webm(opus) → webm の順に、対応している最初のものを選ぶ', () => {
    expect(pickMimeType(() => true)).toBe('audio/mp4')
    expect(pickMimeType((t) => t !== 'audio/mp4')).toBe('audio/webm;codecs=opus')
    expect(pickMimeType((t) => t === 'audio/webm')).toBe('audio/webm')
  })

  it('どの形式も対応していなければ、形式を指定しない', () => {
    expect(pickMimeType(() => false)).toBeUndefined()
    expect(
      pickMimeType(() => {
        throw new Error('not supported')
      }),
    ).toBeUndefined()
  })

  it('形式から codecs を取る', () => {
    expect(baseMimeType('audio/webm;codecs=opus')).toBe('audio/webm')
    expect(baseMimeType('Audio/MP4; codecs=mp4a.40.2')).toBe('audio/mp4')
    expect(baseMimeType('')).toBe('')
  })

  it('ファイル名を形式に合わせる', () => {
    expect(voiceFileName('audio/mp4')).toBe('voice.m4a')
    expect(voiceFileName('audio/mp4;codecs=mp4a.40.2')).toBe('voice.m4a')
    expect(voiceFileName('audio/webm;codecs=opus')).toBe('voice.webm')
    expect(voiceFileName('audio/webm')).toBe('voice.webm')
    expect(voiceFileName('audio/ogg;codecs=opus')).toBe('voice.ogg')
    expect(voiceFileName('')).toBe('voice.webm')
  })

  it('入力欄が空なら、聞き取った文をそのまま入れる', () => {
    expect(appendTranscript('', ' Ankerの充電器がほしい ')).toBe('Ankerの充電器がほしい')
    expect(appendTranscript('   ', '充電器')).toBe('充電器')
  })

  it('すでに文があれば、その後ろに足す', () => {
    expect(appendTranscript('Ankerの充電器', '5000円まで')).toBe('Ankerの充電器 5000円まで')
    expect(appendTranscript('Ankerの充電器\n', '5000円まで')).toBe('Ankerの充電器\n5000円まで')
    expect(appendTranscript('Ankerの充電器 ', '5000円まで')).toBe('Ankerの充電器 5000円まで')
  })

  it('聞き取った文が空なら、入力欄を変えない', () => {
    expect(appendTranscript('充電器', '  ')).toBe('充電器')
  })

  it('上限の文字数を超える分は切る', () => {
    expect(appendTranscript('あいう', 'えおかき', 6)).toBe('あいう えお')
    expect(appendTranscript('', 'a'.repeat(1200), 1000)).toHaveLength(1000)
  })

  it('経過時間を 0:07 の形にする', () => {
    expect(formatElapsed(0)).toBe('0:00')
    expect(formatElapsed(7.9)).toBe('0:07')
    expect(formatElapsed(30)).toBe('0:30')
    expect(formatElapsed(75)).toBe('1:15')
    expect(formatElapsed(-1)).toBe('0:00')
  })

  it('マイクの許可がないときを見分ける', () => {
    expect(micErrorKind({ name: 'NotAllowedError' })).toBe('denied')
    expect(micErrorKind({ name: 'SecurityError' })).toBe('denied')
    expect(micErrorKind({ name: 'NotFoundError' })).toBe('failed')
    expect(micErrorKind(new Error('x'))).toBe('failed')
    expect(micErrorKind(null)).toBe('failed')
  })

  it('MediaRecorder と getUserMedia の両方があるときだけ、録音できるとする', () => {
    const getUserMedia = () => {}
    expect(voiceSupported({ MediaRecorder: class {}, navigator: { mediaDevices: { getUserMedia } } })).toBe(true)
    expect(voiceSupported({ navigator: { mediaDevices: { getUserMedia } } })).toBe(false)
    expect(voiceSupported({ MediaRecorder: class {}, navigator: {} })).toBe(false)
    expect(voiceSupported({})).toBe(false)
  })
})
