import { useAuth, useMe } from '../auth/AuthContext'
import { AppHeader, Row, SectionBand } from '../components/ui'
import { texts } from '../texts/ja'

const t = texts.mypage

export function MyPage() {
  const me = useMe()
  const { logout } = useAuth()
  return (
    <>
      <AppHeader title={t.title} />
      <Row label={<b>{me.display_name}</b>} value={me.is_demo ? t.demoBadge : undefined} />
      <SectionBand>{t.trades}</SectionBand>
      <Row label={t.needsReview} to="/reviews" />
      <Row label={t.bought} to="/orders" />
      <Row label={t.sold} to="/items" />
      <SectionBand>{t.account}</SectionBand>
      <Row label={t.messages} to="/messages" />
      <Row label={t.logout} onClick={() => void logout()} />
    </>
  )
}
