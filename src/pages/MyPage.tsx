import { useAuth, useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { RatingSummary } from '../components/Stars'
import { AppHeader, Row, SectionBand } from '../components/ui'
import { texts } from '../texts/ja'

const t = texts.mypage
const s = texts.settings

export function MyPage() {
  const me = useMe()
  const { logout } = useAuth()
  return (
    <>
      <AppHeader title={t.title} />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '32px var(--gutter) 16px' }}>
        <Avatar url={me.avatar_url} size={64} label={me.display_name} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, letterSpacing: '0.08em' }}>
            {me.display_name}
            {me.is_demo && <span style={{ marginLeft: 12, fontSize: 10, color: 'var(--color-text-sub)' }}>{t.demoBadge}</span>}
          </span>
          <span style={{ fontSize: 11, color: 'var(--color-text-sub)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <RatingSummary avg={me.rating_avg ?? 0} count={me.rating_count ?? 0} />
            <span>{texts.profile.trades(me.completed_trades ?? 0)}</span>
          </span>
          <span style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--color-text-sub)' }}>{me.bio || texts.profile.noBio}</span>
        </div>
      </div>
      <Row label={texts.profile.edit} to="/mypage/profile" />
      <SectionBand>{t.trades}</SectionBand>
      <Row label={t.bought} to="/orders?tab=bought" />
      <Row label={t.sold} to="/orders?tab=sold" />
      <Row label={t.listings} to="/items" />
      <Row label={texts.intents.title} to="/intents" />
      <Row label={t.messages} to="/messages" />
      <SectionBand>{s.section}</SectionBand>
      <Row label={s.account} to="/mypage/settings/account" />
      <Row label={t.addressRow} to="/mypage/address" />
      <Row label={t.paymentRow} to="/mypage/payment" />
      <Row label={s.notifications} to="/mypage/settings/notifications" />
      <Row label={s.features} to="/mypage/settings/features" />
      <Row label={s.display} to="/mypage/settings/display" />
      <SectionBand>{s.support}</SectionBand>
      <Row label={texts.guide.title} to="/guide/sell" />
      <Row label={s.help} to="/help" />
      <Row label={s.legal} to="/legal" />
      <Row label={t.logout} onClick={() => window.confirm(t.logoutConfirm) && void logout()} />
    </>
  )
}
