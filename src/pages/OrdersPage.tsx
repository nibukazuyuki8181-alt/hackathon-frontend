import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { listMyOrders, shipOrder, type Order } from '../api/negotiations'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { texts } from '../texts/ja'

const t = texts.orders

/** 取引（購入と売却）の一覧。出品者は「発送した」を押せる */
export function OrdersPage() {
  const [list, setList] = useState<Order[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listMyOrders().then(setList, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const ship = async (o: Order) => {
    if (!window.confirm(t.shipConfirm)) return
    try {
      await shipOrder(o.id)
      setList(await listMyOrders())
    } catch (e) {
      setError(e instanceof ApiError ? e.message : texts.errors.unknown)
    }
  }

  return (
    <>
      <AppHeader title={t.title} back />
      {error && <Empty>{error}</Empty>}
      {!error && list === null && <AgentLoading label={texts.common.loading} />}
      {list?.length === 0 && <Empty>{t.empty}</Empty>}
      {list?.map((o) => (
        <div key={o.id} style={{ display: 'flex', gap: 16, padding: '16px var(--gutter)', alignItems: 'center' }}>
          <Link to={`/negotiations/${o.negotiation_id}`}>
            {o.item.image_url ? <img className={ui.thumb} src={o.item.image_url} alt="" /> : <span className={ui.thumb} />}
          </Link>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 10, letterSpacing: '0.16em', color: 'var(--color-text-sub)' }}>
              {o.role === 'buyer' ? t.bought : t.sold}　{t.partner(o.role)}：{o.partner.display_name}
            </span>
            <span style={{ fontSize: 14, letterSpacing: '0.06em' }}>{o.item.name}</span>
            <span style={{ fontSize: 11, letterSpacing: '0.08em', color: 'var(--color-text-sub)' }}>
              {t.status[o.status]}　<Link to={`/messages/${o.conversation_id}`}>{texts.messages.open}</Link>
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15 }}>{yen(o.price)}</span>
            {o.role === 'seller' && o.status === 'awaiting_shipment' && (
              <button type="button" className={ui.buttonOutline} style={{ minHeight: 44, width: 'auto', fontSize: 11 }} onClick={() => void ship(o)}>
                {t.ship}
              </button>
            )}
          </div>
        </div>
      ))}
    </>
  )
}
