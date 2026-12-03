import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMyItems, type OwnItemSummary } from '../api/items'
import { listMyNegotiations, runJobs, type Negotiation } from '../api/negotiations'
import { unreadCount } from '../api/notifications'
import { listTodos, type Todo } from '../api/drafts'
import { usePolling } from '../lib/usePolling'
import { yen } from '../lib/format'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { BellIcon, ChecklistIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import { Empty, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { itemStatusKey } from '../lib/itemStatus'
import { texts } from '../texts/ja'
import styles from './HomePage.module.css'

const t = texts.home

/** ホーム。大きなボタン2つと、自分の商品が今していること（取引の一覧は M3 以降で足す） */
export function HomePage() {
  const [items, setItems] = useState<OwnItemSummary[] | null>(null)
  const [negs, setNegs] = useState<Negotiation[]>([])
  const [error, setError] = useState('')

  const [unread, setUnread] = useState(0)
  const [todoCount, setTodoCount] = useState(0)
  const fetchAll = () => Promise.all([listMyItems(), listMyNegotiations(), unreadCount(), listTodos()])
  const apply = ([it, ng, un, td]: [OwnItemSummary[], Negotiation[], { count: number }, Todo[]]) => {
    setItems(it)
    setNegs(ng)
    setUnread(un.count)
    setTodoCount(td.length)
  }

  useEffect(() => {
    fetchAll().then(apply, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  // ホームを開いている間は、裏の処理（マッチング・交渉）を少しずつ進めて表示を新しくする
  usePolling(
    async () => {
      await runJobs()
      apply(await fetchAll())
    },
    8000,
  )

  const review = negs.filter((n) => n.status === 'agreed')
  const running = negs.filter((n) => n.status === 'running')
  const negRow = (n: Negotiation) => (
    <Link key={n.id} to={n.status === 'agreed' ? `/negotiations/${n.id}/review` : `/negotiations/${n.id}`} className={styles.row}>
      {n.item.image_url && <img className={ui.thumb} src={n.item.image_url} alt="" />}
      <span className={styles.rowBody}>
        <span className={styles.name}>{n.item.name}</span>
        <AgentSays busy={n.status === 'running'}>
          {n.status === 'agreed' ? texts.negotiation.homeSay.agreed : n.role === 'seller' ? texts.negotiation.homeSay.running : texts.negotiation.homeSay.runningBuy}
        </AgentSays>
      </span>
      {n.agreed_price !== null && <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15 }}>{yen(n.agreed_price)}</span>}
    </Link>
  )

  return (
    <>
      <header className={styles.header}>
        <span className={styles.logo}>
          <Logo height={18} />
        </span>
        <span style={{ display: 'flex' }}>
          <Link to="/todos" className={styles.bell} aria-label={todoCount > 0 ? texts.todos.title + `（${todoCount}件）` : texts.todos.title}>
            <ChecklistIcon size={20} />
            {todoCount > 0 && <span aria-hidden="true" className={styles.dot} />}
          </Link>
          <Link to="/notifications" className={styles.bell} aria-label={unread > 0 ? texts.notifications.unread : t.notifications}>
            <BellIcon size={20} />
            {unread > 0 && <span aria-hidden="true" className={styles.dot} />}
          </Link>
        </span>
      </header>
      <div className={styles.actions}>
        <Link to="/intents/new" className={ui.button}>
          {t.addIntent}
        </Link>
        <Link to="/items/new" className={ui.buttonOutline}>
          {t.addItem}
        </Link>
      </div>

      {error && <Empty>{error}</Empty>}
      {!error && items === null && <AgentLoading label={texts.common.loading} />}
      {review.length > 0 && (
        <>
          <SectionBand>{texts.negotiation.homeReview}</SectionBand>
          {review.map(negRow)}
        </>
      )}
      {running.length > 0 && (
        <>
          <SectionBand>{texts.negotiation.homeRunning}</SectionBand>
          {running.map(negRow)}
        </>
      )}
      {items?.length === 0 && negs.length === 0 && <Empty>{t.empty}</Empty>}
      {items && items.length > 0 && (
        <>
          <SectionBand>{t.myItems}</SectionBand>
          {items.map((it) => {
            const key = itemStatusKey(it)
            return (
              <Link key={it.id} to={`/items/${it.id}`} className={styles.row}>
                <img className={ui.thumb} src={it.image_url} alt="" />
                <span className={styles.rowBody}>
                  <span className={styles.name}>{it.name}</span>
                  <AgentSays busy={key === 'active' || key === 'negotiating'}>{texts.items.statusShort[key]}</AgentSays>
                </span>
              </Link>
            )
          })}
        </>
      )}
    </>
  )
}
