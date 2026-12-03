import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getFeatures, type Feature } from '../api/home'
import { Agent, AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty } from '../components/ui'
import { texts } from '../texts'
import styles from './FeaturePage.module.css'
import { tr, trPath } from '../lib/tr'

const t = texts.features

/** 特集の画面。分類ごとに「探している人」の数と、その分類を選んだ出品へのボタン */
export function FeaturePage() {
  const { id } = useParams()
  const [data, setData] = useState<{ season: string; features: Feature[] } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    getFeatures().then(setData, (e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])
  const f = data?.features.find((x) => x.id === id)
  if (error || (data && !f))
    return (
      <>
        <AppHeader title={t.title} back />
        <Empty>{error || texts.common.notFound}</Empty>
      </>
    )
  if (!data || !f)
    return (
      <>
        <AppHeader title={t.title} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )
  return (
    <>
      <AppHeader title={t.title} back />
      <div className={styles.hero}>
        <span className={styles.no}>
          {t.no(f.no)}{texts.common.gap}{tr(data.season)}
        </span>
        <h2 className={styles.ttl}>{tr(f.title)}</h2>
        <p className={styles.lead}>{tr(f.lead)}</p>
        <div className={styles.total}>
          <Agent size={30} />
          <span>
            {t.totalLabel}{texts.common.gap}<b>{f.demand}</b> {t.people}
          </span>
        </div>
      </div>
      <ul className={styles.list}>
        {f.categories.map((c) => (
          <li key={c.category_id} className={styles.item}>
            <div className={styles.itemHead}>
              <span className={styles.name}>
                <b>{tr(c.label)}</b>
                <span>{trPath(c.path.split(' > ').slice(1).join(' ／ '))}</span>
              </span>
              <span className={styles.count}>
                {t.demandLabel}
                <b>
                  {c.demand}
                  {t.people}
                </b>
              </span>
            </div>
            <Link to={`/items/new?category=${c.category_id}`} className={styles.sell}>
              {t.sell}
            </Link>
          </li>
        ))}
      </ul>
      <p className={styles.note}>{t.privacy}</p>
      <div className={styles.others}>
        <div className={styles.othersTitle}>{t.others}</div>
        <div className={styles.otherRow}>
          {data.features
            .filter((x) => x.id !== f.id)
            .map((x) => (
              <Link key={x.id} to={`/features/${x.id}`} className={styles.other}>
                {tr(x.title)}
              </Link>
            ))}
        </div>
      </div>
    </>
  )
}
