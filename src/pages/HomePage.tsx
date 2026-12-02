import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMyItems, type OwnItemSummary } from '../api/items'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { BellIcon } from '../components/icons'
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
  const [error, setError] = useState('')

  useEffect(() => {
    listMyItems().then(setItems, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  return (
    <>
      <header className={styles.header}>
        <span className={styles.logo}>
          <Logo height={18} />
        </span>
        <Link to="/notifications" className={styles.bell} aria-label={t.notifications}>
          <BellIcon size={20} />
        </Link>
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
      {items?.length === 0 && <Empty>{t.empty}</Empty>}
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
