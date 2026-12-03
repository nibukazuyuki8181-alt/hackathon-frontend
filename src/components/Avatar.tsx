import { useState } from 'react'
import { Agent } from './agent/Agent'

/** プロフィールのアイコン。写真がない・読み込めないときはキャラクターの顔を出す */
export function Avatar({ url, size = 56, label }: { url?: string; size?: number; label: string }) {
  const [broken, setBroken] = useState(false)
  const box = { width: size, height: size, borderRadius: '50%', flexShrink: 0, border: '1px solid var(--color-line)' } as const
  if (url && !broken) return <img src={url} alt={label} style={{ ...box, objectFit: 'cover' }} onError={() => setBroken(true)} />
  return (
    <span role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafafa' }}>
      <Agent size={size * 0.5} />
    </span>
  )
}
