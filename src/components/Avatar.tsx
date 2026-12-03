import { Agent } from './agent/Agent'

/** プロフィールのアイコン。写真がなければキャラクターの顔を出す */
export function Avatar({ url, size = 56, label }: { url?: string; size?: number; label: string }) {
  const box = { width: size, height: size, borderRadius: '50%', flexShrink: 0, border: '1px solid var(--color-line)' } as const
  if (url) return <img src={url} alt={label} style={{ ...box, objectFit: 'cover' }} />
  return (
    <span role="img" aria-label={label} style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafafa' }}>
      <Agent size={size * 0.5} />
    </span>
  )
}
