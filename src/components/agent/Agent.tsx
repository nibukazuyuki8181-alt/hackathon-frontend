import type { ReactNode } from 'react'
import styles from './agent.module.css'

/**
 * キャラクター（ロゴの「a」の顔）。色は tokens.css から取る。
 * solid は明るく塗った顔（丸枠の中に置く）、line は線だけの顔（発言の横・状況の横）。
 * 動きは、まばたきだけ（端末の「動きを減らす」設定で止まる）。
 */
export function Agent({ size = 56, variant = 'line', flip = false, blink = false }: { size?: number; variant?: 'solid' | 'line'; flip?: boolean; blink?: boolean }) {
  const solid = variant === 'solid'
  // 小さく出すときも線が細くなりすぎないようにする
  const w = solid ? 2.2 : size <= 30 ? 2.3 : 1.5
  return (
    <svg className={styles.agent} width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <circle cx="28" cy="5.5" r="3" className={solid ? styles.fill : styles.stroke} strokeWidth={w} />
      <line x1="28" y1="8.5" x2="28" y2="15" className={styles.stroke} strokeWidth={w} strokeLinecap="round" />
      <path d="M46 51 V33 A18 18 0 1 0 28 51 Z" className={solid ? styles.fill : styles.stroke} strokeWidth={w} strokeLinejoin="round" />
      <rect x="16.5" y="26" width="23" height="14" rx="7" className={solid ? styles.face : styles.stroke} strokeWidth={w} />
      <g className={blink ? styles.blink : undefined}>
        <rect x="22.3" y="29.5" width="3.6" height="7" rx="1.8" className={styles.eye} />
        <rect x="30.1" y="29.5" width="3.6" height="7" rx="1.8" className={styles.eye} />
      </g>
    </svg>
  )
}

/** 丸枠に入れたキャラクター（トップ・ホーム・読み込み中） */
export function AgentCircle({ label, blink = false, size = 84 }: { label?: string; blink?: boolean; size?: number }) {
  return (
    <span className={styles.circle} style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Agent size={Math.round(size * 0.66)} variant="solid" blink={blink} />
    </span>
  )
}

/** 読み込み中（丸枠のキャラクターと文） */
export function AgentLoading({ label }: { label: string }) {
  return (
    <div className={styles.loading} role="status">
      <AgentCircle blink size={64} />
      <span>{label}</span>
    </div>
  )
}

/** 小さなキャラクターと、いまの状況の文を横に並べる（詳細の画面） */
export function AgentLine({ children, flip = false }: { children: ReactNode; flip?: boolean }) {
  return (
    <div className={styles.line}>
      <Agent size={26} flip={flip} />
      <span>{children}</span>
    </div>
  )
}
