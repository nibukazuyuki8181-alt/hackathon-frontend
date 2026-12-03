import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { deleteItem, getItem, updateItem, type NegotiationStyle, type OwnItem } from '../api/items'
import { AppHeader, Empty, Row, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { AgentLoading, AgentStatus } from '../components/agent/Agent'
import { itemStatusKey } from '../lib/itemStatus'
import { ShippingFields } from '../components/ShippingFields'
import { texts } from '../texts/ja'
import styles from './ItemDetailPage.module.css'

const t = texts.itemDetail
const STYLES = Object.keys(texts.styles) as NegotiationStyle[]

/** 出品した商品の詳細（本人だけが見られる） */
export function ItemDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState<OwnItem | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [price, setPrice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getItem(Number(id)).then(
      (it) => {
        setItem(it)
        setPrice(it.min_price === null ? '' : String(it.min_price))
      },
      (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
    )
  }, [id])

  if (error)
    return (
      <>
        <AppHeader title={texts.items.title} back />
        <Empty>{error}</Empty>
      </>
    )
  if (!item)
    return (
      <>
        <AppHeader title={texts.items.title} back />
        <AgentLoading label={texts.common.loading} />
      </>
    )

  const key = itemStatusKey(item)
  const locked = item.status !== 'active'

  const save = async (body: Parameters<typeof updateItem>[1]) => {
    const before = item
    // 押した瞬間に表示を変え、失敗したら戻す（min_price の 0 は空欄）
    setItem({ ...item, ...body, min_price: body.min_price === undefined ? item.min_price : body.min_price || null })
    setBusy(true)
    setMessage('')
    try {
      const it = await updateItem(item.id, body)
      setItem(it)
      setPrice(it.min_price === null ? '' : String(it.min_price))
      setMessage(t.saved)
    } catch (e) {
      setItem(before)
      setMessage(e instanceof ApiError ? e.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(t.deleteConfirm)) return
    setBusy(true)
    try {
      await deleteItem(item.id)
      navigate('/items', { replace: true })
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : texts.errors.unknown)
      setBusy(false)
    }
  }

  const priceText = price.replace(/[,，\s]/g, '')
  /** 入力中の金額。空欄なら null */
  const priceNum = priceText === '' ? null : Number(priceText)

  return (
    <>
      <AppHeader title={item.name} back />
      <div className={styles.layout}>
        <div>
          <div className={styles.photos}>
            {item.images.map((img) => (
              <img key={img.url} src={img.url} alt={texts.sell.photoKinds[img.kind]} />
            ))}
          </div>
          <SectionBand>{t.situation}</SectionBand>
          <div className={styles.situation}>
            <AgentStatus
              state={key === 'active' ? 'searching' : key === 'negotiating' ? 'negotiating' : key === 'sold' ? 'sold' : 'paused'}
              label={texts.items.status[key]}
            />
            {texts.items.status[key]}
            {item.negotiation_id && (
              <Link to={`/negotiations/${item.negotiation_id}`} className={ui.row} style={{ justifyContent: 'center', borderBottom: 'none', fontSize: 12 }}>
                {texts.negotiation.open}
              </Link>
            )}
          </div>
          <SectionBand>{t.details}</SectionBand>
          <Row label={texts.sell.condition} value={texts.conditions[item.condition]} />
          {item.attributes.map((a) => (
            <Row
              key={a.key}
              label={texts.attributes[a.key] ?? a.key}
              value={
                a.value ? (
                  <>
                    {a.value}
                    {a.source && a.source !== 'user' && <span className={ui.tag}>{texts.sell.sources[a.source]}</span>}
                  </>
                ) : (
                  <span style={{ color: 'var(--color-danger)' }}>{texts.sell.notEntered}</span>
                )
              }
            />
          ))}
          <details className={ui.details} style={{ padding: '16px var(--gutter)' }}>
            <summary>{t.knowledge}</summary>
            <p className={ui.note} style={{ whiteSpace: 'pre-wrap', lineHeight: 2, marginTop: 12 }}>{item.knowledge || t.knowledgeNone}</p>
          </details>
        </div>

        <div>
          <SectionBand>{t.settings}</SectionBand>
          <div className={ui.section}>
            {locked && item.status === 'negotiating' && <p className={ui.note}>{t.negotiatingLocked}</p>}
            <label className={ui.field}>
              <span className={ui.labelRow}>
                {texts.sell.minPrice}
                <span className={ui.tag}>{texts.sell.minPriceOptional}</span>
              </span>
              <span className={ui.priceBox}>
                ¥
                <input
                  className={ui.input}
                  inputMode="numeric"
                  value={price}
                  placeholder={t.priceNotSet}
                  disabled={locked}
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d,]/g, ''))}
                />
              </span>
            </label>
            {!locked && priceNum !== item.min_price && (
              <button
                type="button"
                className={ui.buttonOutline}
                disabled={busy}
                onClick={() => void save({ min_price: priceNum ?? 0 })}
              >
                {t.save}（{priceNum === null ? t.priceNotSet : yen(priceNum)}）
              </button>
            )}
            <label className={ui.field}>
              {texts.sell.style}
              <select
                className={ui.select}
                value={item.negotiation_style}
                disabled={locked || busy}
                onChange={(e) =>
                  void save({
                    negotiation_style: e.target.value as NegotiationStyle,
                  })
                }
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {texts.styles[s].label}
                  </option>
                ))}
              </select>
            </label>
            <ShippingFields
              method={item.shipping_method}
              payer={item.shipping_payer}
              disabled={locked || busy}
              onChange={(m, p) => void save({ shipping_method: m, shipping_payer: p })}
            />
          </div>
          {item.status !== 'sold' && (
            <label className={ui.row}>
              <span>{t.acceptOffers}</span>
              <input
                type="checkbox"
                className={ui.toggle}
                checked={item.accept_offers}
                disabled={busy}
                onChange={(e) => void save({ accept_offers: e.target.checked })}
              />
            </label>
          )}
          {message && (
            <p className={ui.note} style={{ padding: '8px var(--gutter)' }} role="status">
              {message}
            </p>
          )}
          {item.status !== 'sold' && (
            <button type="button" className={styles.danger} disabled={busy} onClick={() => void remove()}>
              {t.delete}
            </button>
          )}
        </div>
      </div>
    </>
  )
}
