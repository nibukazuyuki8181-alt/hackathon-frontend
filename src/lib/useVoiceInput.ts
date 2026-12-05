/**
 * 音声入力の録音と文字への変換。録音は端末に保存せず、止めたらそのまま送る。
 * 画面を離れたとき・部品が外れたときは、録音をやめてマイクを放す（そのときは送らない）。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, errorMessage } from '../api/client'
import { transcribeVoice } from '../api/voice'
import { texts } from '../texts'
import { VOICE_MAX_SECONDS, micErrorKind, pickMimeType, voiceSupported } from './voice'

/** idle: 待ち / starting: マイクの許可を待っている / recording: 録音中 / transcribing: 文字にしている */
export type VoiceState = 'idle' | 'starting' | 'recording' | 'transcribing'

type Session = {
  stream?: MediaStream
  recorder?: MediaRecorder
  chunks: Blob[]
  /** 取り消した（止まっても送らない） */
  cancelled: boolean
  tick?: ReturnType<typeof setInterval>
  limit?: ReturnType<typeof setTimeout>
  abort?: AbortController
}

function release(s: Session) {
  if (s.tick !== undefined) clearInterval(s.tick)
  if (s.limit !== undefined) clearTimeout(s.limit)
  s.tick = undefined
  s.limit = undefined
  s.stream?.getTracks().forEach((t) => t.stop())
  s.stream = undefined
}

export function useVoiceInput(onText: (text: string) => void) {
  const [supported] = useState(() => voiceSupported())
  const [state, setState] = useState<VoiceState>('idle')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const session = useRef<Session | null>(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  }, [onText])

  /** いまの録音・変換をやめる（送らない）。マイクも放す */
  const drop = useCallback(() => {
    const s = session.current
    session.current = null
    if (!s) return
    s.cancelled = true
    s.abort?.abort()
    try {
      if (s.recorder && s.recorder.state !== 'inactive') s.recorder.stop()
    } catch {
      // すでに止まっている
    }
    release(s)
  }, [])

  const cancel = useCallback(() => {
    drop()
    setState('idle')
  }, [drop])

  const send = useCallback((s: Session, type: string) => {
    const audio = new Blob(s.chunks, { type })
    s.chunks = []
    if (audio.size === 0) {
      session.current = null
      setState('idle')
      setError(texts.home.voice.noSpeech)
      return
    }
    s.abort = new AbortController()
    setState('transcribing')
    transcribeVoice(audio, s.abort.signal).then(
      (text) => {
        if (s.cancelled) return
        session.current = null
        setState('idle')
        if (text.trim()) onTextRef.current(text)
        else setError(texts.home.voice.noSpeech)
      },
      (e: unknown) => {
        if (s.cancelled) return
        session.current = null
        setState('idle')
        setError(e instanceof ApiError && e.code === 'no_speech' ? texts.home.voice.noSpeech : errorMessage(e))
      },
    )
  }, [])

  /** 録音を始める。ボタンを押した処理の中から、そのまま呼ぶ（iPhone の Safari は、押した直後でないとマイクを使えない） */
  const start = useCallback(() => {
    if (session.current || !voiceSupported()) return
    const s: Session = { chunks: [], cancelled: false }
    session.current = s
    setError('')
    setSeconds(0)
    setState('starting')
    navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (stream) => {
        if (s.cancelled) {
          // 許可を待つあいだに取り消した・画面を離れた
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        s.stream = stream
        try {
          const mimeType = pickMimeType((type) => MediaRecorder.isTypeSupported(type))
          const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
          s.recorder = recorder
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) s.chunks.push(e.data)
          }
          recorder.onerror = () => {
            if (s.cancelled) return
            drop()
            setState('idle')
            setError(texts.home.voice.failed)
          }
          recorder.onstop = () => {
            release(s)
            if (s.cancelled) return
            send(s, recorder.mimeType || mimeType || s.chunks[0]?.type || '')
          }
          recorder.start()
        } catch {
          drop()
          setState('idle')
          setError(texts.home.voice.failed)
          return
        }
        const startedAt = Date.now()
        s.tick = setInterval(() => setSeconds(Math.min(VOICE_MAX_SECONDS, Math.floor((Date.now() - startedAt) / 1000))), 250)
        s.limit = setTimeout(() => {
          if (s.recorder && s.recorder.state !== 'inactive') s.recorder.stop()
        }, VOICE_MAX_SECONDS * 1000)
        setState('recording')
      },
      (e: unknown) => {
        if (s.cancelled) return
        session.current = null
        setState('idle')
        setError(micErrorKind(e) === 'denied' ? texts.home.voice.denied : texts.home.voice.failed)
      },
    )
  }, [drop, send])

  /** 録音を止めて、文字にする */
  const stop = useCallback(() => {
    const r = session.current?.recorder
    if (r && r.state !== 'inactive') r.stop()
  }, [])

  // 画面を離れたら（別のタブ・別のアプリ）録音をやめる。部品が外れたときは、変換もやめる
  useEffect(() => {
    const onHide = () => {
      const s = session.current
      if (document.visibilityState === 'hidden' && s && !s.abort) cancel()
    }
    const onPageHide = () => {
      const s = session.current
      if (s && !s.abort) cancel()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
      drop()
    }
  }, [cancel, drop])

  return { supported, state, seconds, error, start, stop, cancel, clearError: useCallback(() => setError(''), []) }
}
