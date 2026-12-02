import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMyItems, type OwnItemSummary } from '../api/items'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { AppHeader, BottomAction, Empty } from '../components/ui'
import ui from '../components/ui.module.css'
import { itemStatusKey } from '../lib/itemStatus'
import { texts } from '../texts/ja'
import styles from './ItemsPage.module.css'

const t = texts.items

/** 出品した商品の一覧 */
export function ItemsPage() {
  const [items, setItems] = useState<OwnItemSummary[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listMyItems().then(setItems, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  return (
    <>
      <AppHeader title={t.title} />
      {error && <Empty>{error}</Empty>}
      {!error && items === null && <AgentLoading label={texts.common.loading} />}
      {items?.length === 0 && <Empty>{t.empty}</Empty>}
      {items?.map((it) => {
        const key = itemStatusKey(it)
        return (
          <Link key={it.id} to={`/items/${it.id}`} className={styles.row}>
            <img className={ui.thumb} src={it.image_url} alt="" />
            <div className={styles.body}>
              <div className={styles.name}>{it.name}</div>
              <AgentSays busy={key === 'active' || key === 'negotiating'}>{t.statusShort[key]}</AgentSays>
            </div>
            <span className={styles.chev}>›</span>
          </Link>
        )
      })}
      <BottomAction>
        <Link to="/items/new" className={ui.button}>
          {t.add}
        </Link>
      </BottomAction>
    </>
  )
}
