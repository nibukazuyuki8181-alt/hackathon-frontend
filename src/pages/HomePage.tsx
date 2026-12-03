import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMyNegotiations, listMyOrders, runJobs, type Negotiation, type Order } from '../api/negotiations'
import { unreadCount } from '../api/notifications'
import { listTodos, type Todo } from '../api/drafts'
import { getFeatures, getStreet, type Feature, type StreetEvent } from '../api/home'
import { useMe } from '../auth/AuthContext'
import { Ashiato } from '../components/Ashiato'
import { Avatar } from '../components/Avatar'
import { FeatureIcon } from '../components/FeatureIcon'
import { usePolling } from '../lib/usePolling'
import { yen } from '../lib/format'
import { Agent, AgentLoading, AgentSays } from '../components/agent/Agent'
import { BellIcon, ChecklistIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import { Empty } from '../components/ui'
import { texts } from '../texts'
import styles from './HomePage.module.css'
import { tr } from '../lib/tr'

const t = texts.home
/** 1つの欄に出す数。残りは「すべて見る」（または「ほか n件」） */
const PER_SECTION = 5

function Head({ title, count, to }: { title: string; count: number; to?: string }) {
  return (
    <div className={styles.head}>
      <h2 className={styles.headTitle}>
        {title}
        <span className={styles.headCount}>{count}</span>
      </h2>
      {to && count > PER_SECTION && (
        <Link to={to} className={styles.headLink}>
          {t.seeAll}
        </Link>
      )}
    </div>
  )
}

/** 商品の写真。写真がない・読み込めないときも同じ大きさの枠を置いて、行の左端をそろえる */
function Thumb({ url }: { url?: string }) {
  const [broken, setBroken] = useState(false)
  return url && !broken ? (
    <img className={styles.thumb} src={url} alt="" onError={() => setBroken(true)} />
  ) : (
    <span className={styles.thumbEmpty} aria-hidden="true" />
  )
}

/** 写真・商品名・状態の文・金額の1行 */
function Row({ to, image, name, say, busy = false, price }: { to: string; image?: string; name: string; say: string; busy?: boolean; price?: number | null }) {
  return (
    <Link to={to} className={styles.row}>
      <Thumb url={image} />
      <span className={styles.rowBody}>
        <span className={styles.name}>{name}</span>
        <AgentSays busy={busy}>{say}</AgentSays>
      </span>
      {price !== undefined && price !== null && <span className={styles.price}>{yen(price)}</span>}
    </Link>
  )
}

/**
 * ホーム。確認すべきことだけを、写真と一緒に並べる。
 * 上から 足あと → 確認が必要 → 発送待ち → 届くのを待っている → 交渉中 → 特集。
 * 出品と探しものの登録は、下のメニューの「出品」「探しもの」から。
 */
export function HomePage() {
  const me = useMe()
  const [negs, setNegs] = useState<Negotiation[] | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')
  const [unread, setUnread] = useState(0)
  const [todoCount, setTodoCount] = useState(0)
  const [street, setStreet] = useState<StreetEvent[]>([])
  const [features, setFeatures] = useState<{ season: string; features: Feature[] } | null>(null)

  const fetchAll = () =>
    Promise.all([listMyNegotiations(), listMyOrders(), unreadCount(), listTodos(), getStreet(20).catch(() => [] as StreetEvent[])])
  const apply = ([ng, od, un, td, st]: [Negotiation[], Order[], { count: number }, Todo[], StreetEvent[]]) => {
    setNegs(ng)
    setOrders(od)
    setUnread(un.count)
    setTodoCount(td.length)
    setStreet(st)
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

  const review = (negs ?? []).filter((n) => n.status === 'agreed')
  const running = (negs ?? []).filter((n) => n.status === 'running')
  const toShip = orders.filter((o) => o.role === 'seller' && o.stage === 'awaiting')
  // 買った商品: 届くまでと、受け取ったがまだ評価していないもの
  const toReceive = orders.filter((o) => o.role === 'buyer' && o.stage !== 'cancelled' && (o.stage !== 'delivered' || o.my_stars === null))
  const nothing = negs !== null && review.length + running.length + toShip.length + toReceive.length === 0

  const negRow = (n: Negotiation) => (
    <Row
      key={`n${n.id}`}
      to={n.status === 'agreed' ? `/negotiations/${n.id}/review` : `/negotiations/${n.id}`}
      image={n.item.image_url}
      name={n.item.name}
      busy={n.status === 'running'}
      say={n.status === 'agreed' ? t.agreedShort : n.role === 'seller' ? texts.negotiation.homeSay.running : texts.negotiation.homeSay.runningBuy}
      price={n.agreed_price}
    />
  )
  const orderRow = (o: Order) => (
    <Row
      key={`o${o.id}`}
      to={`/orders/${o.id}`}
      image={o.item.image_url}
      name={o.item.name}
      say={o.role === 'seller' ? t.toShipSay : o.stage === 'awaiting' ? t.waitingShipment : o.stage === 'delivered' ? t.rateNow : texts.trade.stages[o.stage]}
      price={o.price}
    />
  )
  const more = (n: number) => n > PER_SECTION && <p className={styles.more}>{t.more(n - PER_SECTION)}</p>

  return (
    <>
      <header className={styles.header}>
        <span className={styles.logo}>
          <Logo height={18} />
        </span>
        <span className={styles.headerIcons}>
          <Link to="/todos" className={styles.bell} aria-label={todoCount > 0 ? texts.todos.title + texts.common.countSuffix(todoCount) : texts.todos.title}>
            <ChecklistIcon size={20} />
            {todoCount > 0 && <span aria-hidden="true" className={styles.dot} />}
          </Link>
          <Link to="/notifications" className={styles.bell} aria-label={unread > 0 ? texts.notifications.unread : t.notifications}>
            <BellIcon size={20} />
            {unread > 0 && <span aria-hidden="true" className={styles.dot} />}
          </Link>
          <Link to="/profile" className={styles.bell} aria-label={texts.profile.open}>
            <Avatar url={me.avatar_url} size={28} label="" />
          </Link>
        </span>
      </header>

      <Ashiato events={street} />

      {error && <Empty>{error}</Empty>}
      {!error && negs === null && <AgentLoading label={texts.common.loading} />}

      {review.length > 0 && (
        <section className={styles.section}>
          <Head title={texts.negotiation.homeReview} count={review.length} to="/todos" />
          {review.slice(0, PER_SECTION).map(negRow)}
        </section>
      )}
      {toShip.length > 0 && (
        <section className={styles.section}>
          <Head title={t.toShip} count={toShip.length} to="/orders?tab=sold" />
          {toShip.slice(0, PER_SECTION).map(orderRow)}
        </section>
      )}
      {toReceive.length > 0 && (
        <section className={styles.section}>
          <Head title={t.toReceive} count={toReceive.length} to="/orders?tab=bought" />
          {toReceive.slice(0, PER_SECTION).map(orderRow)}
        </section>
      )}
      {running.length > 0 && (
        <section className={styles.section}>
          <Head title={texts.negotiation.homeRunning} count={running.length} />
          {running.slice(0, PER_SECTION).map(negRow)}
          {more(running.length)}
        </section>
      )}

      {nothing && (
        <section className={styles.nothing}>
          <Agent size={44} />
          <p className={styles.nothingTitle}>{t.nothing}</p>
          <p className={styles.nothingLead}>{t.nothingLead}</p>
        </section>
      )}

      {features && features.features.length > 0 && (
        <section className={styles.features} aria-label={texts.features.section}>
          <div className={styles.featuresLabel}>{texts.features.section}</div>
          <h2 className={styles.featuresTitle}>{tr(features.season)}</h2>
          <p className={styles.featuresLead}>{texts.features.lead}</p>
          <div className={styles.shelf}>
            {features.features.map((f) => (
              <Link key={f.id} to={`/features/${f.id}`} className={styles.card}>
                <span className={styles.cardNo}>{texts.features.no(f.no)}</span>
                <span className={styles.cardTitle}>{tr(f.title)}</span>
                <span className={styles.cardSub}>{tr(f.sub)}</span>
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
    </>
  )
}
