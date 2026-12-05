import { useEffect, useReducer, useRef, useState } from 'react'
import { ApiError, errorMessage } from '../api/client'
import { listMessages, sendMessage, suggestReplies, type ChatMessage } from '../api/conversations'
import { texts } from '../texts'
import { mergeMessages, nextCursor } from './chatMessages'
import { assistReducer, initialAssist } from './replyAssist'
import { usePolling } from './usePolling'

/**
 * 1つの会話のメッセージ（読み込み・数秒ごとの読み直し・送信・送れない文の知らせ・返信アシスト）。
 * メッセージの画面と、取引の画面の中のメッセージ欄で同じものを使う。
 */
export function useThread(cid: number) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([])
  // 最初の読み込み: null は読み込み中、'' は読めた、文があれば失敗
  const [loadError, setLoadError] = useState<string | null>(null)
  const [pollError, setPollError] = useState('')
  const [blocked, setBlocked] = useState('')
  const [sendError, setSendError] = useState('')
  // 返信アシスト（AI の文案）。文案を押すと入力欄に入れるだけで、送るのは本人
  const [assist, dispatchAssist] = useReducer(assistReducer, initialAssist)
  // 「これより後」を取りにいく位置。サーバーから読んだ分だけで進める（送った分では進めない）
  const cursor = useRef(0)

  const fetchNew = async () => {
    const fetched = await listMessages(cid, cursor.current)
    cursor.current = nextCursor(cursor.current, fetched)
    setMsgs((prev) => mergeMessages(prev, fetched))
  }
  const loadFirst = () =>
    fetchNew().then(
      () => setLoadError(''),
      (e: unknown) => setLoadError(errorMessage(e)),
    )
  useEffect(() => {
    void loadFirst()
    // 開いたときに1回だけ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const retryFirst = () => {
    setLoadError(null)
    void loadFirst()
  }

  // 数秒ごとに新しいメッセージを読む。失敗は画面の中に小さく出し、次に成功したら消す
  usePolling(
    () =>
      fetchNew().then(
        () => setPollError(''),
        (e: unknown) => setPollError(errorMessage(e)),
      ),
    4000,
    loadError === '',
  )

  /** 送る。送れなかったら false（書いた文は入力欄に残す） */
  const send = async (body: string) => {
    setBlocked('')
    setSendError('')
    try {
      const sent = await sendMessage(cid, body)
      setMsgs((prev) => mergeMessages(prev, [sent]))
      // 送ったあとは、前の文案はもう合わないので閉じる
      dispatchAssist({ type: 'close' })
      return true
    } catch (e) {
      // 連絡先の交換・アプリの外での支払いを含む文は送れない。書いた文は残す
      if (e instanceof ApiError && e.code === 'message_blocked') setBlocked(texts.messages.blocked[String(e.data.reason)] ?? e.message)
      else setSendError(errorMessage(e))
      return false
    }
  }

  const askAssist = async () => {
    const request = assistReducer(assist, { type: 'ask' }).request
    dispatchAssist({ type: 'ask' })
    if (request === assist.request) return
    try {
      dispatchAssist({ type: 'answered', request, suggestions: await suggestReplies(cid) })
    } catch (e) {
      dispatchAssist({ type: 'failed', request, message: errorMessage(e) })
    }
  }

  return { msgs, loadError, pollError, blocked, sendError, assist, dispatchAssist, send, askAssist, retryFirst }
}

export type Thread = ReturnType<typeof useThread>
