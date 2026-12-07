import { Link } from 'react-router'
import { yen } from '../lib/format'
import { type CandidateGroup, groupCount } from '../lib/intentProgress'
import { texts } from '../texts'
import { LikeButton } from './LikeButton'
import styles from './CandidateTiles.module.css'

const t = texts.agent.tab.buy.tiles

/**
 * 探すタブの候補（12/7 案）。探しもの1つごとに、見出し（名前と件数）と、写真の四角を3列で並べる（左右の余白なし）。
 * 金額がまとまった候補は写真と金額（まだ開いていなければ「NEW」）、相談中の候補は「● 相談中」の印。
 * 相談中の商品は、金額がまとまるまで見せない（サーバーも写真を返さない）ので、写真の代わりに地の色の四角。
 * 右上には、いいねのハート（12/7。四角のリンクの外に重ねて置く。押しても画面は移らない）。
 */
export function CandidateTiles({ group }: { group: CandidateGroup }) {
  const c = groupCount(group)
  const headingId = `cand-${group.intent.id}`
  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <div className={styles.head}>
        <Link id={headingId} to={`/intents/${group.intent.id}`} className={styles.name}>
          {group.title}
        </Link>
        <span className={styles.count}>{c.kind === 'candidates' ? t.candidates(c.total, c.negotiating) : t.negotiating(c.n)}</span>
      </div>
      <ul className={styles.grid}>
        {group.tiles.map((x) => (
          <li key={x.negotiationId} className={styles.cell}>
            <Link
              to={x.link}
              className={styles.tile}
              aria-label={x.kind === 'matched' ? [x.isNew ? t.newLabel : '', x.name ?? '', x.price != null ? yen(x.price) : ''].filter(Boolean).join(' ') : [x.name ?? '', t.negotiatingLabel].filter(Boolean).join(' ')}
            >
              {x.imageUrl ? <img className={styles.pic} src={x.imageUrl} alt="" loading="lazy" /> : <span className={styles.pic} aria-hidden="true" />}
              {x.isNew && (
                <span className={styles.new} aria-hidden="true">
                  {t.new}
                </span>
              )}
              {x.kind === 'matched' ? (
                x.price != null && (
                  <span className={styles.price} aria-hidden="true">
                    {yen(x.price)}
                  </span>
                )
              ) : (
                <span className={styles.talking} aria-hidden="true">
                  <span className={styles.dot} />
                  {t.negotiatingBadge}
                </span>
              )}
            </Link>
            {x.itemId != null && <LikeButton itemId={x.itemId} liked={x.liked} />}
          </li>
        ))}
      </ul>
    </section>
  )
}
