import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { texts } from '../texts'
import styles from './ui.module.css'

/**
 * ok: 進めるボタンの文字 / danger: 進めるボタンを赤にする（取り消せない操作）/ cancel: やめるボタンの文字
 * title: 太字の見出し（あれば message はその下の説明）/ sheet: 画面の下から出る面にする（スマホで指が届きやすい）
 */
export type ConfirmOptions = { ok?: string; danger?: boolean; cancel?: string; title?: string; sheet?: boolean }

type Ask = ConfirmOptions & { message: string; ok: string; resolve: (v: boolean) => void }

/**
 * アプリの中の確認。`const [confirm, dialog] = useConfirm()` とし、dialog を画面のどこかに置く。
 * `await confirm('…', { ok: '削除する' })` が true なら進める。
 */
export function useConfirm(): [(message: string, opts?: ConfirmOptions) => Promise<boolean>, ReactNode] {
  const [ask, setAsk] = useState<Ask | null>(null)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (ask && d && !d.open) d.showModal()
  }, [ask])

  const confirm = useCallback(
    (message: string, opts: ConfirmOptions = {}) => new Promise<boolean>((resolve) => setAsk({ ...opts, message, ok: opts.ok ?? texts.common.ok, resolve })),
    [],
  )
  const close = (v: boolean) => {
    ask?.resolve(v)
    setAsk(null)
  }

  const dialog = ask ? (
    <dialog
      ref={ref}
      className={ask.sheet ? `${styles.dialog} ${styles.dialogSheet}` : styles.dialog}
      aria-label={ask.title ?? ask.message}
      onCancel={() => close(false)}
      onClose={() => close(false)}
      // 面の外（暗い部分）を押したら、やめる
      onClick={(e) => {
        if (ask.sheet && e.target === e.currentTarget) close(false)
      }}
    >
      {ask.sheet && <span className={styles.dialogGrip} aria-hidden="true" />}
      {ask.title && <h2 className={styles.dialogTitle}>{ask.title}</h2>}
      <p className={styles.dialogText}>{ask.message}</p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.buttonOutline} onClick={() => close(false)}>
          {ask.cancel ?? texts.common.cancel}
        </button>
        <button type="button" className={styles.button} data-tone={ask.danger ? 'danger' : undefined} onClick={() => close(true)}>
          {ask.ok}
        </button>
      </div>
    </dialog>
  ) : null
  return [confirm, dialog]
}
