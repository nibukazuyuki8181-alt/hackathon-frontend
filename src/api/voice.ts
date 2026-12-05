/** 音声を文字にする（POST /voice/transcribe）。録音はフィールド file で送る */
import { baseMimeType, voiceFileName } from '../lib/voice'
import { request } from './client'

export async function transcribeVoice(audio: Blob, signal?: AbortSignal): Promise<string> {
  // 形式の「;codecs=…」は外して送る（サーバーが形式の名前だけで見分けられるように）
  const type = baseMimeType(audio.type)
  const body = new FormData()
  body.append('file', type === audio.type ? audio : new Blob([audio], { type }), voiceFileName(type))
  const r = await request<{ text?: string } | undefined>('/voice/transcribe', { method: 'POST', body, signal })
  return r?.text ?? ''
}
