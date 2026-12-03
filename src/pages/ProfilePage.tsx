import { Link } from 'react-router'
import { useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { RatingSummary } from '../components/Stars'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './ProfilePage.module.css'

const t = texts.profile

/** 自分のプロフィール（取引の相手に見える内容）。ホームの右上のアイコンから開く */
export function ProfilePage() {
  const me = useMe()
  return (
    <>
      <AppHeader title={t.title} back />
      <div className={styles.card}>
        <Avatar url={me.avatar_url} size={96} label={me.display_name} />
        <h2 className={styles.name}>{me.display_name}</h2>
        <div className={styles.stats}>
          <RatingSummary avg={me.rating_avg ?? 0} count={me.rating_count ?? 0} />
          <span>{t.trades(me.completed_trades ?? 0)}</span>
        </div>
        <p className={styles.bio}>{me.bio || t.noBio}</p>
        <p className={ui.note} style={{ margin: 0, textAlign: 'center' }}>
          {t.seenByPartner}
        </p>
        <Link to="/mypage/profile" className={ui.buttonOutline} style={{ marginTop: 8 }}>
          {t.edit}
        </Link>
      </div>
    </>
  )
}
