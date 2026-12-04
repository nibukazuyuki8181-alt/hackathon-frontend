import { getMyRatings } from '../api/me'
import { useMe } from '../auth/AuthContext'
import { AgentLoading } from '../components/agent/Agent'
import { RatingItem, RatingSummary } from '../components/Stars'
import { AppHeader, Empty, ErrorState } from '../components/ui'
import ui from '../components/ui.module.css'
import { useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.rating

/** もらった評価（GET /me/ratings。公開された評価だけ。新しい順） */
export function RatingsPage() {
  const me = useMe()
  const res = useResource(getMyRatings, [])
  return (
    <div className={ui.page}>
      <AppHeader title={t.receivedTitle} back backTo="/mypage" />
      <p style={{ margin: 0, padding: '20px var(--gutter) 0', fontSize: 18, fontWeight: 700 }}>
        <RatingSummary avg={me.rating_avg} count={me.rating_count} />
      </p>
      {res.loading && <AgentLoading label={texts.common.loading} />}
      {res.error && <ErrorState message={res.error} onRetry={() => void res.reload()} />}
      {res.data && res.data.length === 0 && <Empty>{t.receivedEmpty}</Empty>}
      {res.data && res.data.length > 0 && (
        <ul style={{ margin: 0, padding: '8px var(--gutter) 32px' }}>
          {res.data.map((r, i) => (
            <RatingItem key={`${r.created_at ?? ''}-${i}`} rating={r} />
          ))}
        </ul>
      )}
    </div>
  )
}
