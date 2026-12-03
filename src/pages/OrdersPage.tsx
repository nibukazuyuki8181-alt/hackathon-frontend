import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { listMyOrders, type Order } from '../api/negotiations'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { texts } from '../texts'
import styles from './OrdersPage.module.css'
import { tr } from '../lib/tr'

type Tab = 'bought' | 'sold'

/** 取引の一覧。「購入した商品」「出品した商品」に分け、押すと取引の画面へ */
export function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'sold' ? 'sold' : 'bought'
  const [list, setList] = useState<Order[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listMyOrders().then(setList, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const shown = (list ?? []).filter((o) => (tab === 'bought' ? o.role === 'buyer' : o.role === 'seller'))
  return (
    <>
      <AppHeader title={texts.trade.title} back />
      <div role="tablist" aria-label={texts.trade.title} className={styles.tabs}>
        {(['bought', 'sold'] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={styles.tab} onClick={() => setParams({ tab: k }, { replace: true })}>
            {k === 'bought' ? texts.mypage.bought : texts.mypage.sold}
          </button>
        ))}
      </div>
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list && shown.length === 0 && <Empty>{texts.orders.empty}</Empty>}
      <div role="tabpanel">
        {shown.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} className={styles.row}>
            {o.item.image_url ? <img className={ui.thumb} src={o.item.image_url} alt="" /> : <span className={styles.thumbEmpty} />}
            <span className={styles.body}>
              <span className={styles.name}>{o.item.name}</span>
              <span className={styles.sub}>
                {texts.trade.partner(o.role)}{texts.common.colon}{tr(o.partner.display_name)}
              </span>
              <span className={styles.stage} data-stage={o.stage}>
                {texts.trade.stages[o.stage] ?? ''}
              </span>
            </span>
            <span className={styles.price}>{yen(o.price)}</span>
          </Link>
        ))}
      </div>
    </>
  )
}
