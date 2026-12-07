import { useParams, useSearchParams } from 'react-router'
import { getConversationPartner } from '../api/conversations'
import { AgentLoading } from '../components/agent/Agent'
import { Avatar } from '../components/Avatar'
import { ReportProblem } from '../components/ReportProblem'
import { RatingItem, RatingSummary } from '../components/Stars'
import { AppHeader, ErrorState } from '../components/ui'
import ui from '../components/ui.module.css'
import { partnerOf, recentRatings } from '../lib/partner'
import { useResource } from '../lib/useResource'
import { texts } from '../texts'
import styles from './PartnerProfilePage.module.css'

const t = texts.messages

/**
 * メッセージの相手のプロフィール（GET /conversations/{id}/partner。当事者だけが見られる）。
 * 出すのは、アイコン・名前・評価・ひとこと・最近の評価だけ（メールアドレスや本名は、API も返さない）。
 */
export function PartnerProfilePage() {
  const cid = Number(useParams().id)
  const res = useResource(() => getConversationPartner(cid), [cid])
  const p = res.data
  // 戻る先: 商品の詳細から開いたときはそこへ（?back=。アプリの中の道だけ受け付ける）。ほかはメッセージの画面
  const from = useSearchParams()[0].get('back') ?? ''
  const back = from.startsWith('/') && !from.startsWith('//') ? from : `/messages/${cid}`

  if (!p)
    return (
      <div className={ui.page}>
        <AppHeader title={t.profile.title} back backTo={back} />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  const { name, avatarUrl } = partnerOf({ partner_name: p.display_name, partner_avatar_url: p.avatar_url }, t.partnerFallback)
  const recent = recentRatings(p.recent_ratings)
  const rated = !!p.rating_count && p.rating_avg != null
  const bio = (p.bio ?? '').trim()

  return (
    <div className={ui.page}>
      <AppHeader title={t.profile.title} back backTo={back} />
      <section className={styles.head}>
        <Avatar url={avatarUrl} size={64} name={name} />
        <div className={styles.headText}>
          <h2 className={styles.name}>{name}</h2>
          {rated && (
            <p className={styles.rating}>
              <RatingSummary avg={p.rating_avg} count={p.rating_count} />
            </p>
          )}
        </div>
      </section>

      {bio && <p className={styles.bio}>{bio}</p>}

      {/* 件数はあるのに中身が返ってこないときは、「まだありません」と食い違うので節ごと出さない */}
      {(recent.length > 0 || !rated) && (
        <section className={styles.ratings} aria-labelledby="partner-ratings">
          <h2 id="partner-ratings" className={styles.h2}>
            {t.profile.recent}
          </h2>
          {recent.length === 0 ? (
            <p className={ui.note} style={{ paddingTop: 8 }}>
              {texts.rating.none}
            </p>
          ) : (
            <ul className={styles.list}>
              {recent.map((r, i) => (
                <RatingItem key={`${r.created_at ?? ''}-${i}`} rating={r} />
              ))}
            </ul>
          )}
        </section>
      )}

      {/* メッセージの画面と同じ「問題を報告する」（「この相手とは今後取引しない」も選べる） */}
      <div className={styles.report}>
        <ReportProblem targetType="conversation" targetId={cid} />
      </div>
    </div>
  )
}
