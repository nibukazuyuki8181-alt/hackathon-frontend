import { Link, useSearchParams } from 'react-router'
import { listMyOrders } from '../api/negotiations'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty, ErrorState, Thumb } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.orders
type Tab = 'bought' | 'sold'

/** 取引の履歴。「購入」「売却」に分け、押すと取引の画面へ（終わった取引も、ここから見られる） */
export function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'sold' ? 'sold' : 'bought'
  const res = useResource(listMyOrders, [])
  const shown = (res.data ?? []).filter((o) => (tab === 'bought' ? o.role === 'buyer' : o.role === 'seller'))
  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back backTo="/mypage/settings/account" />
      <div role="radiogroup" aria-label={t.title} className={ui.choice} style={{ padding: '16px var(--gutter) 4px' }}>
        {(['bought', 'sold'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={tab === k} onClick={() => setParams({ tab: k }, { replace: true })}>
            {t[k]}
          </button>
        ))}
      </div>
      {res.error && <ErrorState message={res.error} onRetry={() => void res.reload()} />}
      {res.loading && <AgentLoading label={texts.common.loading} />}
      {res.data && shown.length === 0 && <Empty>{t.empty}</Empty>}
      {shown.map((o) => (
        <Link key={o.id} to={`/orders/${o.id}`} className={ui.row}>
          <Thumb url={o.item.image_url} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontWeight: 700 }}>{o.item.name}</span>
            <span className={ui.note}>{texts.trade.stages[o.stage] ?? ''}</span>
          </span>
          <span style={{ fontWeight: 700 }}>{yen(o.price)}</span>
        </Link>
      ))}
    </div>
  )
}
