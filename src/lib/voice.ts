/**
 * 音声入力のうち、画面や端末に触れない部分（録音の形式・ファイル名・文字の足し方・エラーの見分け）。
 * 録音そのものは useVoiceInput.ts。
 */

/** 録音の最長の長さ（秒）。過ぎたら自動で止めて送る */
export const VOICE_MAX_SECONDS = 30

/** 録音の形式の候補。上から順に、端末が対応している最初のものを使う（iPhone の Safari は audio/mp4） */
export const VOICE_MIME_CANDIDATES = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'] as const

/** 端末が対応している録音の形式を選ぶ。どれも対応していなければ undefined（形式を指定せずに録音する） */
export function pickMimeType(isSupported: (type: string) => boolean): string | undefined {
  return VOICE_MIME_CANDIDATES.find((type) => {
    try {
      return isSupported(type)
    } catch {
      return false
    }
  })
}

/** 形式から「;codecs=…」などを取った部分（audio/webm;codecs=opus → audio/webm） */
export function baseMimeType(mimeType: string): string {
  return mimeType.split(';')[0].trim().toLowerCase()
}

/** 送るときのファイル名。形式が分からなければ voice.webm */
export function voiceFileName(mimeType: string): string {
  const base = baseMimeType(mimeType)
  if (base === 'audio/mp4' || base === 'audio/m4a' || base === 'audio/x-m4a' || base === 'audio/aac') return 'voice.m4a'
  if (base === 'audio/ogg') return 'voice.ogg'
  if (base === 'audio/wav' || base === 'audio/x-wav' || base === 'audio/wave') return 'voice.wav'
  if (base === 'audio/mpeg') return 'voice.mp3'
  return 'voice.webm'
}

/**
 * 入力欄の文に、聞き取った文を足す。すでに文があれば、その後ろに足す
 * （間は、文の終わりが改行・空白ならそのまま、ほかは空白1つ）。max 文字を超える分は切る。
 */
export function appendTranscript(current: string, transcript: string, max = Infinity): string {
  const added = transcript.trim()
  if (!added) return current
  const joined = current.trim() === '' ? added : /\s$/.test(current) ? current + added : `${current} ${added}`
  return joined.slice(0, max)
}

/** 経過時間の表示（7 → 0:07） */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** マイクを使い始められなかった理由。denied は許可がない、failed はそのほか（マイクがない・ほかで使用中など） */
export function micErrorKind(e: unknown): 'denied' | 'failed' {
  const name = typeof e === 'object' && e !== null && 'name' in e ? (e as { name?: unknown }).name : undefined
  return name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'failed'
}

type VoiceEnv = { MediaRecorder?: unknown; navigator?: { mediaDevices?: { getUserMedia?: unknown } } }

/** 録音できる環境か（MediaRecorder と getUserMedia の両方がある） */
export function voiceSupported(env: VoiceEnv = globalThis as VoiceEnv): boolean {
  return typeof env.MediaRecorder === 'function' && typeof env.navigator?.mediaDevices?.getUserMedia === 'function'
}
