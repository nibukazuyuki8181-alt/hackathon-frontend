import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { texts } from '../texts/ja'
import styles from './ui.module.css'

/** 画面上部の見出し。中央にタイトル、左に戻る、右に任意の操作 */
export function AppHeader({ title, right, back }: { title: string; right?: ReactNode; back?: boolean }) {
  const navigate = useNavigate()
  return (
    <header className={styles.header}>
      {back && (
        <div className={styles.headerLeft}>
          <button type="button" className={styles.iconButton} aria-label={texts.common.back} onClick={() => navigate(-1)}>
            ‹
          </button>
        </div>
      )}
      <h1 className={styles.headerTitle}>{title}</h1>
      {right && <div className={styles.headerRight}>{right}</div>}
    </header>
  )
}

/** 画面下に固定する主ボタンの台（1画面1つ） */
export function BottomAction({ children }: { children: ReactNode }) {
  return <div className={styles.bottomAction}>{children}</div>
}

/** 灰色の帯の見出し */
export function SectionBand({ children }: { children: ReactNode }) {
  return <div className={styles.band}>{children}</div>
}

/** 一覧の1行。to があればリンク、onClick があればボタン */
export function Row({
  label,
  value,
  to,
  onClick,
}: {
  label: ReactNode
  value?: ReactNode
  to?: string
  onClick?: () => void
}) {
  const inner = (
    <>
      <span>{label}</span>
      <span className={styles.rowSub}>
        {value}
        {(to || onClick) && ' ›'}
      </span>
    </>
  )
  if (to)
    return (
      <Link to={to} className={styles.row}>
        {inner}
      </Link>
    )
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={styles.row}>
        {inner}
      </button>
    )
  return <div className={styles.row}>{inner}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className={styles.empty}>{children}</p>
}
