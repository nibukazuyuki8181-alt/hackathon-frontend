import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { texts } from '../texts'
import styles from './ui.module.css'

type Ask = { message: string; ok: string; danger?: boolean; resolve: (v: boolean) => void }

/**
 * アプリの中の確認。`const [confirm, dialog] = useConfirm()` とし、dialog を画面のどこかに置く。
 * `await confirm('…', { ok: '削除する' })` が true なら進める。
 */
export function useConfirm(): [(message: string, opts?: { ok?: string; danger?: boolean }) => Promise<boolean>, ReactNode] {
  const [ask, setAsk] = useState<Ask | null>(null)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (ask && d && !d.open) d.showModal()
  }, [ask])

  const confirm = useCallback(
    (message: string, opts: { ok?: string; danger?: boolean } = {}) =>
      new Promise<boolean>((resolve) => setAsk({ message, ok: opts.ok ?? texts.common.ok, danger: opts.danger, resolve })),
    [],
  )
  const close = (v: boolean) => {
    ask?.resolve(v)
    setAsk(null)
  }

  const dialog = ask ? (
    <dialog ref={ref} className={styles.dialog} aria-label={ask.message} onCancel={() => close(false)} onClose={() => close(false)}>
      <p className={styles.dialogText}>{ask.message}</p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.buttonOutline} onClick={() => close(false)}>
          {texts.common.cancel}
        </button>
        <button type="button" className={styles.button} onClick={() => close(true)}>
          {ask.ok}
        </button>
      </div>
    </dialog>
  ) : null
  return [confirm, dialog]
}
