import { useEffect, useState } from 'react'
import { getHealth } from './api/client'
import { Logo } from './components/Logo'
import { texts } from './texts/ja'

type Status = 'checking' | 'ok' | 'ng'

/** 早期デプロイ用の画面。FE → BE の疎通を確認する。 */
export default function App() {
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    const controller = new AbortController()
    getHealth(controller.signal)
      .then((h) => setStatus(h.status === 'ok' ? 'ok' : 'ng'))
      .catch((e) => {
        if (!controller.signal.aborted) {
          console.error(e)
          setStatus('ng')
        }
      })
    return () => controller.abort()
  }, [])

  const color =
    status === 'ok' ? 'var(--color-success)' : status === 'ng' ? 'var(--color-danger)' : 'var(--color-text-sub)'

  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: '64px var(--gutter)', textAlign: 'center' }}>
      <h1 style={{ margin: 0, display: 'flex', justifyContent: 'center' }}>
        <Logo height={40} />
      </h1>
      <p style={{ margin: '8px 0 32px', color: 'var(--color-text-sub)', fontSize: 13 }}>{texts.tagline}</p>
      <p role="status" style={{ color, fontWeight: 700 }}>
        {texts.health[status]}
      </p>
    </main>
  )
}
