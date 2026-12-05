import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { NegotiationStyle } from '../api/items'
import { texts } from '../texts'
import { AlertIcon, BackIcon } from './icons'
import styles from './ui.module.css'

/**
 * 画面上部の見出し。左に戻る、中央にタイトル、右に任意の操作。
 * 戻る先の履歴がないとき（リンクから直接開いたとき）は backTo（なければホーム）へ移る。
 */
export function AppHeader({
  title,
  sub,
  right,
  back,
  backTo = '/',
  onBack,
  align = 'center',
  titleLink,
}: {
  title: string
  sub?: ReactNode
  right?: ReactNode
  back?: boolean
  backTo?: string
  /** 戻るボタンの動きを画面の側で決める（同じ画面の中で前の段に戻るとき） */
  onBack?: () => void
  align?: 'center' | 'start'
  /** タイトルを押せるようにする（メッセージの相手のプロフィールなど）。before はタイトルの左に置くもの（アイコン） */
  titleLink?: { to: string; label: string; before?: ReactNode }
}) {
  const navigate = useNavigate()
  const goBack = () => {
    if (onBack) return onBack()
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate(backTo, { replace: true })
  }
  const heading = (
    <h1 className={styles.headerTitle}>
      {title}
      {sub && <span className={styles.headerSub}>{sub}</span>}
    </h1>
  )
  return (
    <header className={styles.header} data-align={align}>
      <div className={styles.headerSide}>
        {back && (
          <button type="button" className={styles.iconButton} aria-label={texts.common.back} onClick={goBack}>
            <BackIcon />
          </button>
        )}
      </div>
      {titleLink ? (
        <Link to={titleLink.to} className={styles.headerLink} aria-label={titleLink.label}>
          {titleLink.before}
          {heading}
        </Link>
      ) : (
        heading
      )}
      <div className={styles.headerSide}>{right}</div>
    </header>
  )
}

/** 画面下に置く主ボタンの台（1画面1つ） */
export function BottomAction({ children }: { children: ReactNode }) {
  return <div className={styles.bottomAction}>{children}</div>
}

/** 区切りの見出し */
export function SectionBand({ children }: { children: ReactNode }) {
  return <h2 className={styles.band}>{children}</h2>
}

/** 一覧の1行。to があればリンク、onClick があればボタン */
export function Row({
  label,
  value,
  to,
  onClick,
  state,
}: {
  label: ReactNode
  value?: ReactNode
  to?: string
  onClick?: () => void
  state?: unknown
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
      <Link to={to} state={state} className={styles.row}>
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

/** オン・オフの切り替え */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={styles.switch} onClick={() => onChange(!checked)} />
}

const STYLES = Object.keys(texts.styles) as NegotiationStyle[]

/** 交渉の進め方（3つから1つ） */
export function StyleChoice({ value, onChange, disabled }: { value: NegotiationStyle; onChange: (s: NegotiationStyle) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label={texts.sell.style} className={styles.choice}>
      {STYLES.map((s) => (
        <button key={s} type="button" role="radio" aria-checked={value === s} disabled={disabled} title={texts.styles[s].description} onClick={() => value !== s && onChange(s)}>
          {texts.styles[s].short}
        </button>
      ))}
    </div>
  )
}

/** 商品の写真の小さな四角。写真がなければ地の色だけ */
export function Thumb({ url, large }: { url?: string | null; large?: boolean }) {
  const cls = large ? styles.thumbLarge : styles.thumb
  return url ? <img className={cls} src={url} alt="" /> : <span className={cls} aria-hidden="true" />
}

/** 注意の枠（未確認の項目・うまくいかなかったとき）。children に押せるものを置ける */
export function Alert({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <div className={styles.alert} role="status">
      <AlertIcon />
      <div className={styles.alertBody}>
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  )
}

/** 最初の読み込みに失敗したときの、画面いっぱいの表示。やり直すボタンを必ず出す */
export function ErrorState({ message, onRetry, children }: { message: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div className={styles.state} role="alert">
      <p className={styles.stateTitle}>{texts.errors.loadFailedTitle}</p>
      <p className={styles.stateBody}>{message}</p>
      <div className={styles.stateActions}>
        {onRetry && (
          <button type="button" className={styles.button} onClick={onRetry}>
            {texts.common.retry}
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

/** 読み直しや操作に失敗したときの、画面の中の小さな知らせ。次に成功したら消える */
export function InlineNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className={styles.inlineNotice} role="status">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          {texts.common.retry}
        </button>
      )}
    </div>
  )
}

/** 取引の進み具合（売買が成立 → 発送 → 受け取り）。now は今の段（0〜2）、3 ならすべて済み */
export function TradeProgress({ now }: { now: number }) {
  return (
    <ol className={styles.progress} aria-label={texts.trade.progressLabel}>
      {texts.trade.progress.map((name, i) => (
        <li key={name} data-state={i < now ? 'done' : i === now ? 'now' : 'todo'} aria-current={i === now ? 'step' : undefined}>
          {name}
        </li>
      ))}
    </ol>
  )
}
