import { Link, useParams } from 'react-router'
import { getTrade } from '../api/trade'
import { CheckIcon } from '../components/icons'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.purchase.done

/** 購入完了。商品名と金額は取引から読む（読めなくても、完了したことと次の行き先は出す） */
export function PurchaseDonePage() {
  const { id } = useParams()
  const trade = useResource(() => getTrade(Number(id)), [id]).data
  return (
    <div className={ui.page} style={{ alignItems: 'center', padding: '0 24px' }}>
      <div
        style={{ marginTop: 'min(140px, 16vh)', width: 84, height: 84, borderRadius: 42, background: 'var(--color-accent-soft)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        aria-hidden="true"
      >
        <CheckIcon />
      </div>
      <h1 style={{ margin: '24px 0 0', fontSize: 24, fontWeight: 700 }}>{t.title}</h1>
      <p className={ui.stateBody} style={{ marginTop: 10, fontSize: 15, lineHeight: 1.8, textAlign: 'center', minHeight: '3.6em' }} role="status">
        {trade && (
          <>
            {trade.item.name}
            <br />
            {t.paid(yen(trade.price))}
            <br />
            <span style={{ fontSize: 12, color: 'var(--color-text-faint)' }}>{t.demo}</span>
          </>
        )}
      </p>
      <div className={ui.card} style={{ marginTop: 32, width: '100%', fontSize: 14, lineHeight: 1.8, color: 'var(--color-text-soft)' }}>{t.next}</div>
      <div style={{ marginTop: 'auto', width: '100%', padding: '32px 0 36px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Link to={`/orders/${id}`} replace className={ui.button}>
          {t.toTrade}
        </Link>
        <Link to="/wants" replace className={ui.buttonOutline}>
          {t.toTab}
        </Link>
        {trade && trade.conversation_id > 0 && (
          <Link to={`/messages/${trade.conversation_id}`} className={ui.buttonText}>
            {t.message}
          </Link>
        )}
      </div>
    </div>
  )
}
