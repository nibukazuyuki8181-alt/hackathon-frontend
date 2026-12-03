import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMyItems, type OwnItemSummary } from '../api/items'
import { deleteDraft, listDrafts, type Draft } from '../api/drafts'
import { AgentLoading, AgentSays } from '../components/agent/Agent'
import { AppHeader, BottomAction, Empty, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { itemStatusKey } from '../lib/itemStatus'
import { locale, texts } from '../texts'
import styles from './ItemsPage.module.css'

const t = texts.items

/** 出品した商品の一覧 */
export function ItemsPage() {
  const [items, setItems] = useState<OwnItemSummary[] | null>(null)
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])

  useEffect(() => {
    listMyItems().then(setItems, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
    listDrafts().then(setDrafts, () => {})
  }, [])

  const removeDraft = async (id: number) => {
    if (!window.confirm(texts.drafts.removeConfirm)) return
    await deleteDraft(id).catch(() => {})
    setDrafts((p) => p.filter((d) => d.id !== id))
  }

  return (
    <>
      <AppHeader title={t.title} />
      {error && <Empty>{error}</Empty>}
      {!error && items === null && <AgentLoading label={texts.common.loading} />}
      {drafts.length > 0 && (
        <>
          <SectionBand>{texts.drafts.title}</SectionBand>
          {drafts.map((d) => (
            <div key={d.id} className={styles.row} style={{ paddingRight: 8 }}>
              <Link to={`/items/new?draft=${d.id}`} style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 0, color: 'inherit', textDecoration: 'none' }}>
                {d.images[0] ? <img className={ui.thumb} src={d.images[0].url} alt="" /> : <span className={ui.thumb} />}
                <div className={styles.body}>
                  <div className={styles.name}>{d.name || texts.drafts.untitled}</div>
                  <span className={ui.note} style={{ margin: 0 }}>
                    {new Date(d.updated_at).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
              </Link>
              <button type="button" className={ui.iconButton} aria-label={`${d.name || texts.drafts.untitled}${texts.common.gap}${texts.drafts.remove}`} onClick={() => void removeDraft(d.id)}>
                ×
              </button>
            </div>
          ))}
          <SectionBand>{t.title}</SectionBand>
        </>
      )}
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
