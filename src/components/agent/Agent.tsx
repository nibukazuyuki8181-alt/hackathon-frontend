import { useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import styles from './agent.module.css'

type Tone = 'light' | 'dark'

/**
 * キャラクター（ロゴの「a」の顔を黒い線画にしたもの）。
 * light は白い体（標準・相手側）、dark は黒い体（交渉の場面での自分側）。
 * 画面の文は商品を主語にし、「エージェント」とは書かない（05_UI/UIの原則.md）。
 */
export function Agent({
  size = 40,
  tone = 'light',
  blink = false,
  flip = false,
  className = '',
  style,
}: {
  size?: number
  tone?: Tone
  blink?: boolean
  flip?: boolean
  className?: string
  style?: CSSProperties
}) {
  const body = tone === 'dark' ? '#000' : '#fff'
  const screen = tone === 'dark' ? '#fff' : '#000'
  const cls = [styles.agent, blink ? styles.blink : '', flip ? styles.flip : '', className].filter(Boolean).join(' ')
  // 押すと、その場で一回だけぴょんと跳ねる（行やリンクの中でも、押したのがキャラなら移動しない）
  const [hop, setHop] = useState(0)
  const onHop = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setHop((n) => n + 1)
  }
  return (
    <span key={hop} className={styles.hopper} data-hop={hop > 0 || undefined} onClick={onHop} aria-hidden="true">
      <svg className={cls} style={style} width={size} height={(size * 72) / 60} viewBox="0 0 60 72" aria-hidden="true">
        <line x1="30" y1="12" x2="30" y2="6" stroke="#000" strokeWidth="1.5" />
        <circle cx="30" cy="5" r="3.2" fill={body} stroke="#000" strokeWidth="1.5" />
        <path d="M8 34 a22 22 0 0 1 44 0 V56 H38 V52 a22 22 0 0 1 -30 -18 Z" fill={body} stroke="#000" strokeWidth="1.5" />
        <rect x="16" y="26" width="28" height="16" rx="8" fill={screen} />
        <rect className={styles.eye} x="23" y="29" width="4" height="10" rx="2" fill="var(--color-eye)" />
        <rect className={styles.eye} x="33" y="29" width="4" height="10" rx="2" fill="var(--color-eye)" />
        <line x1="24" y1="56" x2="23" y2="68" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="36" y1="56" x2="37" y2="68" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  )
}

const House = ({ right }: { right: number }) => (
  <svg className={styles.house} style={{ right }} width="24" height="26" viewBox="0 0 28 30" aria-hidden="true">
    <path d="M2 14 L14 3 L26 14 V29 H2 Z" fill="#fff" stroke="#000" strokeWidth="1" />
    <rect x="11" y="18" width="6" height="11" fill="none" stroke="#000" strokeWidth="1" />
  </svg>
)

const Lens = ({ size = 18, className = '' }: { size?: number; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="16" cy="16" r="12" fill="rgba(255,255,255,0.35)" stroke="#000" strokeWidth="2.5" />
    <line x1="25" y1="25" x2="37" y2="37" stroke="#000" strokeWidth="4" strokeLinecap="round" />
  </svg>
)

/**
 * 点線の道を歩く。out = 出品（左から右、家へ向かう）、want = 探しもの（虫めがねを持って右から左）、
 * back = 不成立で戻ってくる、run = 読み込み中の小走り。
 */
export function AgentPath({
  mode = 'out',
  label,
}: {
  mode?: 'out' | 'want' | 'back' | 'run' | 'loop'
  /** 読み上げ用の説明 */
  label: string
}) {
  const walker = mode === 'back' ? styles.walkerBack : mode === 'run' ? styles.runner : mode === 'want' ? styles.walkerBack : styles.walker
  return (
    <div className={styles.path} role="img" aria-label={label}>
      <div className={styles.line} />
      {(mode === 'out' || mode === 'back') && (
        <>
          <House right={48} />
          <House right={0} />
        </>
      )}
      <div className={walker}>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <Agent size={mode === 'run' ? 26 : 34} flip={mode === 'back' || mode === 'want'} className={mode === 'run' ? styles.bobFast : styles.bob} />
          {mode === 'want' && (
            <span style={{ order: -1, marginRight: -4, marginBottom: 18 }}>
              <Lens className={styles.swing} />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/** 写真の読み取り中: 虫めがねで写真を見る */
export function AgentSearching({ photoUrl, label }: { photoUrl?: string; label: string }) {
  return (
    <div role="img" aria-label={label} style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
      <span className={styles.search}>
        {photoUrl ? (
          <img src={photoUrl} alt="" style={{ width: 96, height: 72, objectFit: 'cover' }} />
        ) : (
          <span style={{ display: 'block', width: 96, height: 72, background: '#f0f0f0' }} />
        )}
        <Lens size={28} className={styles.lens} />
      </span>
      <Agent size={30} />
    </div>
  )
}

/** 商品の状況に合わせた姿: 探す＝歩く、相談中＝向かい合う、まとまった・成立＝並ぶ */
export function AgentStatus({ state, label }: { state: 'searching' | 'negotiating' | 'agreed' | 'paused' | 'sold'; label: string }) {
  let figure: ReactNode
  if (state === 'searching') {
    figure = (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <Agent size={36} className={styles.bob} />
        <span style={{ width: 64, borderTop: '1px dashed #000', marginBottom: 4 }} />
      </div>
    )
  } else if (state === 'negotiating') {
    figure = (
      <div className={styles.pair} style={{ gap: 24 }}>
        <Agent size={36} tone="dark" />
        <Agent size={36} flip />
      </div>
    )
  } else if (state === 'agreed' || state === 'sold') {
    figure = (
      <div className={styles.pair}>
        <Agent size={36} tone="dark" className={state === 'sold' ? styles.jump : styles.bow} />
        <Agent size={36} flip className={state === 'sold' ? styles.jumpLate : styles.bow} />
      </div>
    )
  } else {
    figure = <Agent size={36} blink />
  }
  return (
    <div role="img" aria-label={label} style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
      {figure}
    </div>
  )
}

/** 一覧の行に添える小さな顔と、今していることの一言 */
export function AgentSays({ children, busy = false }: { children: ReactNode; busy?: boolean }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, letterSpacing: '0.08em', color: 'var(--color-text-sub)' }}>
      <Agent size={14} />
      <span>
        {children}
        {busy && (
          <span className={styles.dots} aria-hidden="true">
            <span>・</span>
            <span>・</span>
            <span>・</span>
          </span>
        )}
      </span>
    </span>
  )
}

/** 読み込み中（くるくる回る印の代わり） */
export function AgentLoading({ label }: { label: string }) {
  return (
    <div style={{ padding: '64px var(--gutter)', display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 360, margin: '0 auto' }}>
      <span style={{ fontSize: 11, letterSpacing: '0.16em', color: 'var(--color-text-sub)' }}>{label}</span>
      <AgentPath mode="run" label={label} />
    </div>
  )
}

/**
 * 交渉の経過: 黒（自分）と白（相手）の2体が、提示のたびに一歩ずつ近づき、まとまると並ぶ。
 * progress は 0（始まり）〜 1（まとまった）。
 */
export function AgentApproach({ progress, agreed, label }: { progress: number; agreed: boolean; label: string }) {
  const p = Math.max(0, Math.min(1, progress))
  const shift = `calc(${p} * (50% - 44px))`
  return (
    <div className={styles.path} role="img" aria-label={label} style={{ height: 80 }}>
      <div className={styles.line} />
      <div style={{ position: 'absolute', bottom: 12, left: shift, transition: 'left 0.8s ease' }}>
        <Agent size={36} tone="dark" className={agreed ? styles.jump : styles.bob} />
      </div>
      <div style={{ position: 'absolute', bottom: 12, right: shift, transition: 'right 0.8s ease' }}>
        <Agent size={36} flip className={agreed ? styles.jumpLate : styles.bob} />
      </div>
    </div>
  )
}
