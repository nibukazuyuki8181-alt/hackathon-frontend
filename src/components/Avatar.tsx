import { useState } from 'react'

/** プロフィールのアイコン。写真がない・読み込めないときは、名前の頭文字を丸の中に出す */
export function Avatar({ url, size = 56, name }: { url?: string; size?: number; name: string }) {
  const [broken, setBroken] = useState(false)
  const box = { width: size, height: size, borderRadius: '50%', flexShrink: 0 } as const
  if (url && !broken) return <img src={url} alt="" style={{ ...box, objectFit: 'cover' }} onError={() => setBroken(true)} />
  return (
    <span aria-hidden="true" style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-surface)', fontSize: size * 0.4, fontWeight: 600 }}>
      {[...name.trim()][0]?.toUpperCase() ?? ''}
    </span>
  )
}
