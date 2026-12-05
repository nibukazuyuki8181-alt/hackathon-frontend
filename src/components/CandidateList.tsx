import { Link } from 'react-router'
import type { IntentCandidate } from '../api/intents'
import { candidateLink } from '../lib/agentLinks'
import { dateTime, yen } from '../lib/format'
import { texts } from '../texts'
import { ChevronIcon } from './icons'
import styles from './CandidateList.module.css'

const t = texts.want.candidates

/**
 * 探しものに並んだ候補（3件まで）。金額がまとまった商品は、写真・商品名・まとまった金額・期限を出し、押すと購入の確認を開く。
 * 相談中の候補は商品をまだ見せないので、件数だけを1行で出す。
 */
export function CandidateList({ intentId, candidates }: { intentId: number; candidates: IntentCandidate[] }) {
  const matched = candidates.filter((c) => c.status === 'matched')
  const negotiating = candidates.length - matched.length
  if (matched.length === 0) return null
  return (
    <>
      <ul className={styles.list}>
        {matched.map((c) => (
          <li key={c.negotiation_id}>
            <Link to={candidateLink(c.negotiation_id, intentId)} className={styles.card}>
              {c.image_url ? <img className={styles.pic} src={c.image_url} alt="" /> : <span className={styles.pic} aria-hidden="true" />}
              <span className={styles.text}>
                <span className={styles.name}>{c.item_name || t.noName}</span>
                {c.agreed_price != null && <span className={styles.price}>{yen(c.agreed_price)}</span>}
                {c.expires_at && <span className={styles.until}>{t.until(dateTime(c.expires_at))}</span>}
              </span>
              <span className={styles.chevron}>
                <ChevronIcon />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {negotiating > 0 && <p className={styles.more}>{t.more(negotiating)}</p>}
    </>
  )
}
