import type { PublicProfile } from '../api/negotiations'
import { texts } from '../texts'
import { Avatar } from './Avatar'
import { RatingSummary } from './Stars'
import { tr } from '../lib/tr'

/** 取引の相手のプロフィール（ニックネーム・アイコン・ひとこと・評価・取引の数だけ） */
export function ProfileCard({ profile, caption }: { profile: PublicProfile; caption: string }) {
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px var(--gutter)' }}>
      <Avatar url={profile.avatar_url} size={48} label={tr(profile.display_name)} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        <span style={{ fontSize: 10, letterSpacing: '0.16em', color: 'var(--color-text-sub)' }}>{caption}</span>
        <span style={{ fontSize: 14, letterSpacing: '0.06em' }}>
          {tr(profile.display_name)}
        </span>
        <span style={{ fontSize: 11, color: 'var(--color-text-sub)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <RatingSummary avg={profile.rating_avg} count={profile.rating_count} />
          <span>{texts.profile.trades(profile.completed_trades)}</span>
        </span>
        {profile.bio && <span style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--color-text-sub)' }}>{tr(profile.bio)}</span>}
      </div>
    </div>
  )
}
