import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { listMyItems, type OwnItemSummary } from '../api/items'
import { listMyIntents, type OwnIntent } from '../api/intents'
import { listMyNegotiations, runJobs, type Negotiation } from '../api/negotiations'
import { unreadCount } from '../api/notifications'
import { listTodos, type Todo } from '../api/drafts'
import { getFeatures, getStreet, type Feature, type StreetEvent } from '../api/home'
import { Ashiato } from '../components/Ashiato'
import { FeatureIcon } from '../components/FeatureIcon'
import { usePolling } from '../lib/usePolling'
import { yen } from '../lib/format'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { BellIcon, ChecklistIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import { BottomAction, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'
import styles from './HomePage.module.css'

const t = texts.home
/** 「確認が必要」「交渉中」に出す数。残りは「すべて見る」から */
const PER_SECTION = 3

/** 小さな明朝の見出しと、件数・すべて見る */
function Head({ title, count, to }: { title: string; count?: number; to?: string }) {
  return (
    <div className={styles.head}>
      <h2 className={styles.headTitle}>
        {title}
        {count !== undefined && <span className={styles.headCount}>{count}</span>}
      </h2>
      {to && (
        <Link to={to} className={styles.headLink}>
          {t.seeAll}
        </Link>
      )}
    </div>
  )
}

/** 商品の小さな写真。写真がないときも同じ大きさの枠を置いて、行の左端をそろえる */
function Thumb({ url }: { url?: string }) {
  return url ? (
    <img className={styles.thumb} src={url} alt="" />
  ) : (
    <span className={styles.thumbEmpty} aria-hidden="true" />
  )
}

/** ホーム。上から 足あと → あなたの取引（確認が必要・交渉中・出品と探しもの）→ 特集。2つのボタンは画面の下に固定 */
export function HomePage() {
  const [items, setItems] = useState<OwnItemSummary[] | null>(null)
  const [intents, setIntents] = useState<OwnIntent[]>([])
  const [negs, setNegs] = useState<Negotiation[]>([])
  const [error, setError] = useState('')
  const [unread, setUnread] = useState(0)
  const [todoCount, setTodoCount] = useState(0)
  const [street, setStreet] = useState<StreetEvent[]>([])
  const [features, setFeatures] = useState<{ season: string; features: Feature[] } | null>(null)

  const fetchAll = () =>
    Promise.all([
      listMyItems(),
      listMyNegotiations(),
      unreadCount(),
      listTodos(),
      getStreet(20).catch(() => [] as StreetEvent[]),
      listMyIntents().catch(() => [] as OwnIntent[]),
    ])
  const apply = ([it, ng, un, td, st, ins]: [OwnItemSummary[], Negotiation[], { count: number }, Todo[], StreetEvent[], OwnIntent[]]) => {
    setItems(it)
    setNegs(ng)
    setUnread(un.count)
    setTodoCount(td.length)
    setStreet(st)
    setIntents(ins)
  }

  useEffect(() => {
    getFeatures().then(setFeatures, () => {})
  }, [])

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
  const selling = items?.filter((i) => i.status === 'active' || i.status === 'negotiating').length ?? 0
  const searching = intents.filter((i) => i.status === 'active' || i.status === 'negotiating').length

  const negRow = (n: Negotiation) => (
    <Link key={n.id} to={n.status === 'agreed' ? `/negotiations/${n.id}/review` : `/negotiations/${n.id}`} className={styles.row}>
      <Thumb url={n.item.image_url} />
      <span className={styles.rowBody}>
        <span className={styles.name}>{n.item.name}</span>
        <AgentSays busy={n.status === 'running'}>
          {n.status === 'agreed' ? t.agreedShort : n.role === 'seller' ? texts.negotiation.homeSay.running : texts.negotiation.homeSay.runningBuy}
        </AgentSays>
      </span>
      {n.agreed_price !== null && <span className={styles.price}>{yen(n.agreed_price)}</span>}
    </Link>
  )

  const entry = (to: string, label: string, value: ReactNode) => (
    <Link to={to} className={styles.entry}>
      <span>{label}</span>
      <span className={styles.entryValue}>
        {value}
        <span aria-hidden="true">›</span>
      </span>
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

      <Ashiato events={street} />

      {error && <Empty>{error}</Empty>}
      {!error && items === null && <AgentLoading label={texts.common.loading} />}

      {review.length > 0 && (
        <section className={styles.section}>
          <Head title={texts.negotiation.homeReview} count={review.length} to={review.length > PER_SECTION ? '/todos' : undefined} />
          {review.slice(0, PER_SECTION).map(negRow)}
        </section>
      )}
      {running.length > 0 && (
        <section className={styles.section}>
          <Head title={texts.negotiation.homeRunning} count={running.length} />
          {running.slice(0, PER_SECTION).map(negRow)}
          {running.length > PER_SECTION && <p className={styles.more}>{t.more(running.length - PER_SECTION)}</p>}
        </section>
      )}

      {items !== null && (
        <section className={styles.section}>
          <Head title={t.mine} />
          <div className={styles.entries}>
            {entry('/items', t.myItems, t.count(selling))}
            {entry('/intents', texts.intents.title, t.count(searching))}
          </div>
          {items.length === 0 && negs.length === 0 && intents.length === 0 && <p className={styles.more}>{t.empty}</p>}
        </section>
      )}

      {features && features.features.length > 0 && (
        <section className={styles.features} aria-label={texts.features.section}>
          <div className={styles.featuresLabel}>{texts.features.section}</div>
          <h2 className={styles.featuresTitle}>{features.season}</h2>
          <p className={styles.featuresLead}>{texts.features.lead}</p>
          <div className={styles.shelf}>
            {features.features.map((f) => (
              <Link key={f.id} to={`/features/${f.id}`} className={styles.card}>
                <span className={styles.cardNo}>{texts.features.no(f.no)}</span>
                <span className={styles.cardTitle}>{f.title}</span>
                <span className={styles.cardSub}>{f.sub}</span>
                <span className={styles.cardFoot}>
                  <span className={styles.cardCount}>
                    {texts.features.demandLabel}
                    <br />
                    <b>{f.demand}</b> {texts.features.people}
                  </span>
                  <FeatureIcon name={f.icon} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2つのボタンは、スクロールしても画面の下（メニューの上）に固定 */}
      <BottomAction>
        <div className={styles.actions}>
          <Link to="/intents/new" className={ui.button}>
            {t.addIntent}
          </Link>
          <Link to="/items/new" className={ui.buttonOutline}>
            {t.addItem}
          </Link>
        </div>
      </BottomAction>
    </>
  )
}
