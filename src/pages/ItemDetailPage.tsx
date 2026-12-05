import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import { deleteItem, getItem, updateItem, type Attribute, type ImageKind, type ItemUpdate, type OwnItem } from '../api/items'
import { AddItemPhotos } from '../components/AddItemPhotos'
import { AgentLine, AgentLoading } from '../components/agent/Agent'
import { PhotoGallery } from '../components/PhotoGallery'
import gallery from '../components/PhotoGallery.module.css'
import { ShippingFields } from '../components/ShippingFields'
import { AppHeader, ErrorState, Row, StyleChoice, Switch } from '../components/ui'
import { useConfirm } from '../components/useConfirm'
import ui from '../components/ui.module.css'
import { REQUEST_HASH } from '../lib/agentCards'
import { yen } from '../lib/format'
import { photoKindFor } from '../lib/itemPhotos'
import { formatPriceInput, isValidPrice, parsePrice } from '../lib/price'
import { DESCRIPTION_MAX } from '../lib/sellFlow'
import { useAction, useResource } from '../lib/useResource'
import { texts } from '../texts'

const t = texts.itemDetail

const statusKey = (item: OwnItem): keyof typeof t.status =>
  item.status === 'sold' ? 'sold' : item.status === 'negotiating' ? 'negotiating' : item.min_price === null ? 'needPrice' : item.accept_offers ? 'active' : 'paused'

/**
 * 出品した商品の詳細（本人だけが見られる）。金額・交渉の進め方・打診を受けるかを変えられる（金額の相談中でも変えられる）。
 * 進行中の相談は、人数だけを出す（それぞれの金額は、売れるまで出品者には見せない。交渉の画面への入口も置かない）。
 */
export function ItemDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const agent = useAgent()
  const res = useResource(() => getItem(Number(id)), [id])
  const { busy, error, run } = useAction()
  const [saved, setSaved] = useState(false)
  const [priceEdit, setPriceEdit] = useState<string | null>(null)
  const [attrEdit, setAttrEdit] = useState<Record<string, string> | null>(null)
  // 商品の説明を直している間は、書きかけの文が入る
  const [descEdit, setDescEdit] = useState<string | null>(null)
  const [requestLater, setRequestLater] = useState(false)
  // 写真を足す欄。開いている間は、選んでいる写真の種類が入る
  const [photoKind, setPhotoKind] = useState<ImageKind | null>(null)
  const { hash } = useLocation()
  const [confirm, dialog] = useConfirm()
  const item = res.data

  // 「売る」タブの「お願いあり」から来たときは、お願いの位置まで下げる
  const loaded = !!item
  useEffect(() => {
    if (loaded && hash === REQUEST_HASH) document.getElementById(REQUEST_HASH.slice(1))?.scrollIntoView({ block: 'center' })
  }, [loaded, hash])

  if (!item)
    return (
      <div className={ui.page}>
        <AppHeader title={t.title} back backTo="/sells" />
        {res.error ? <ErrorState message={res.error} onRetry={() => void res.reload()} /> : <AgentLoading label={texts.common.loading} />}
      </div>
    )

  // 売れた商品だけ変えられない。金額の相談中でも変えられる（内容を変える・止めると、進行中の相談は取り消される）
  const locked = item.status === 'sold'
  const negotiating = item.negotiating_count ?? 0
  const matched = item.matched_count ?? 0
  // 人数の文（金額は出さない）。人数が返らない古いサーバーでは、状態の文だけ
  const people = item.status === 'sold' ? [] : [matched > 0 ? t.people.matched(matched) : '', negotiating > 0 ? t.people.negotiating(negotiating) : ''].filter(Boolean)
  const ongoing = item.status === 'negotiating' || people.length > 0
  /** 進行中の相談があるときは、取り消されることを確かめてから進める */
  const sure = async (message: string, ok: string = t.changeOk) => !ongoing || (await confirm(message, { ok }))
  const needPrice = item.min_price === null && item.status === 'active'
  const missing = item.attributes.filter((a) => !a.value)
  // お願いに答えるには、どの写真を撮ればよいか
  const requestKind = photoKindFor(missing.map((a) => a.key))
  const requestPhoto = t.requestPhoto(texts.sell.photoKinds[requestKind])

  /** 押した時点で表示を変え、保存できなければ元に戻す */
  const save = async (body: ItemUpdate, optimistic: Partial<OwnItem> = {}) => {
    const before = item
    setSaved(false)
    res.setData({ ...item, ...optimistic })
    const ok = await run(async () => res.setData(await updateItem(item.id, body)))
    if (ok) {
      setSaved(true)
      void agent.reload()
    } else res.setData(before)
    return ok
  }

  const savePrice = async () => {
    const price = parsePrice(priceEdit ?? '')
    if (!isValidPrice(price)) return
    // 上げると、新しい金額に届かずにまとまっていた相談だけ取り消される（下げたときは何も取り消されない）
    if (matched > 0 && item.min_price !== null && price > item.min_price && !(await sure(t.raiseConfirm))) return
    if (await save({ min_price: price }, { min_price: price })) setPriceEdit(null)
  }
  const saveAttrs = async () => {
    if (!attrEdit) return
    const attributes: Attribute[] = item.attributes.map((a) => {
      const v = attrEdit[a.key]
      if (v === undefined || v === (a.value ?? '')) return a
      return v.trim() ? { key: a.key, value: v, verification_status: 'user_confirmed', source: 'user' } : { key: a.key, value: null, verification_status: 'unknown', source: null }
    })
    if (attributes.every((a, i) => a === item.attributes[i])) return setAttrEdit(null)
    if (!(await sure(t.changeConfirm))) return
    if (await save({ attributes }, { attributes })) setAttrEdit(null)
  }
  const saveDescription = async () => {
    if (descEdit === null) return
    const description = descEdit.trim()
    if (description === item.description) return setDescEdit(null)
    if (!(await sure(t.changeConfirm))) return
    if (await save({ description }, { description })) setDescEdit(null)
  }
  const setAcceptOffers = async (v: boolean) => {
    if (!v && !(await sure(t.stopConfirm, t.stopOk))) return
    await save({ accept_offers: v }, { accept_offers: v })
  }
  const remove = async () => {
    if (!(await confirm(t.deleteConfirm, { ok: t.deleteOk }))) return
    const ok = await run(() => deleteItem(item.id))
    if (ok) {
      void agent.reload()
      navigate('/sells', { replace: true })
    }
  }

  const editingPrice = priceEdit !== null || needPrice
  const priceText = priceEdit ?? ''
  const priceNum = parsePrice(priceText)

  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back backTo="/sells" />
      <section id="photos" className={ui.section} style={{ gap: 0 }}>
        <PhotoGallery
          images={item.images}
          trailing={
            item.status !== 'sold' && (
              <button type="button" className={gallery.add} aria-expanded={photoKind !== null} onClick={() => setPhotoKind((k) => (k ? null : 'main'))}>
                <span aria-hidden="true">＋</span>
                {t.addPhoto}
              </button>
            )
          }
        />
        <AddItemPhotos
          item={item}
          kind={photoKind}
          onKind={setPhotoKind}
          onClose={() => setPhotoKind(null)}
          onUpdated={(next) => {
            res.setData(next)
            void agent.reload()
          }}
        />
        <h2 style={{ margin: '16px 0 10px', fontSize: 20, fontWeight: 700, lineHeight: 1.5 }}>{item.name}</h2>
        <AgentLine>{t.status[statusKey(item)]}</AgentLine>
        {people.length > 0 && (
          <div className={ui.cardOutline} style={{ marginTop: 14, gap: 4 }}>
            {people.map((line) => (
              <strong key={line} style={{ fontSize: 15 }}>
                {line}
              </strong>
            ))}
            <span className={ui.fieldHint}>{t.people.note}</span>
          </div>
        )}
      </section>
      {/* 金額がまとまった相手が2人以上いる間は、どの相手あてか分からないので出さない */}
      {!!item.conversation_id && matched <= 1 && <Row label={texts.messages.open} to={`/messages/${item.conversation_id}`} />}

      {needPrice && (
        <section className={ui.section} style={{ paddingTop: 0 }}>
          <div className={ui.cardOutline}>
            <strong>{t.setPriceTitle}</strong>
            <span style={{ fontSize: 14 }}>{t.setPriceBody}</span>
          </div>
        </section>
      )}

      {item.has_request && !requestLater && !attrEdit && item.status !== 'sold' && (
        <section id={REQUEST_HASH.slice(1)} className={ui.section} style={{ paddingTop: 0 }}>
          <div className={ui.cardOutline}>
            <strong style={{ fontSize: 14 }}>{t.requestTitle}</strong>
            <span style={{ fontSize: 14, lineHeight: 1.7 }}>
              {missing.length > 0 && t.requestBody(missing.map((a) => texts.attributes[a.key] ?? a.key).join(texts.common.sep))}
              {requestPhoto[0]}
              <strong>{requestPhoto[1]}</strong>
              {requestPhoto[2]}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className={ui.buttonCard}
                style={{ width: 'auto', borderRadius: 22, padding: '6px 18px' }}
                onClick={() => {
                  // 写真を足す欄を、お願いに合う種類を選んだ状態で開く（欄は写真の並びのすぐ下）
                  setPhotoKind(requestKind)
                  document.getElementById('photos')?.scrollIntoView({ block: 'start' })
                }}
              >
                {t.requestAddPhoto}
              </button>
              <button type="button" className={ui.buttonSmall} onClick={() => setAttrEdit({})}>
                {t.requestOpen}
              </button>
              <button type="button" className={ui.buttonText} style={{ width: 'auto' }} onClick={() => setRequestLater(true)}>
                {t.requestLater}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className={ui.section} style={{ gap: 0, paddingTop: 0 }}>
        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--color-line)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14 }}>{t.minPrice}</div>
              <div className={ui.fieldHint}>{t.hidden}</div>
            </div>
            {!editingPrice && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className={ui.priceMid}>{item.min_price === null ? t.notSet : yen(item.min_price)}</span>
                {!locked && (
                  <button type="button" className={ui.buttonText} style={{ width: 'auto', color: 'var(--color-accent)' }} onClick={() => setPriceEdit(formatPriceInput(String(item.min_price ?? '')))}>
                    {t.change}
                  </button>
                )}
              </div>
            )}
          </div>
          {editingPrice && !locked && (
            <div className={ui.fieldGroup} style={{ marginTop: 12, gap: 10 }}>
              <span className={ui.priceBox}>
                ¥
                <input inputMode="numeric" aria-label={t.minPrice} value={priceText} onChange={(e) => setPriceEdit(formatPriceInput(e.target.value))} />
              </span>
              <p className={ui.note} style={{ fontSize: 12 }}>
                {isValidPrice(priceNum) ? t.priceConsent(yen(priceNum)) : t.needPrice}
              </p>
              <div className={ui.dialogActions}>
                {!needPrice ? (
                  <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => setPriceEdit(null)}>
                    {t.cancel}
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" className={ui.button} disabled={busy || !isValidPrice(priceNum)} onClick={() => void savePrice()}>
                  {t.save}
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--color-line)' }}>
          <div style={{ fontSize: 14, marginBottom: 10 }}>{texts.sell.style}</div>
          <StyleChoice value={item.negotiation_style} disabled={locked || busy} onChange={(s) => void save({ negotiation_style: s }, { negotiation_style: s })} />
        </div>

        {item.status !== 'sold' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '7px 0', borderBottom: '1px solid var(--color-line)' }}>
            <span style={{ fontSize: 14 }}>{t.acceptOffers}</span>
            <Switch label={t.acceptOffers} checked={item.accept_offers} disabled={busy} onChange={(v) => void setAcceptOffers(v)} />
          </div>
        )}

        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--color-line)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 14 }}>{t.description}</div>
            {descEdit === null && !locked && (
              <button type="button" className={ui.buttonText} style={{ width: 'auto', color: 'var(--color-accent)' }} onClick={() => setDescEdit(item.description)}>
                {t.change}
              </button>
            )}
          </div>
          {descEdit === null ? (
            <p className={ui.note} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: item.description ? 'var(--color-text)' : undefined }}>{item.description || t.descriptionNone}</p>
          ) : (
            <div className={ui.fieldGroup} style={{ marginTop: 8, gap: 10 }}>
              <textarea className={ui.textarea} aria-label={t.description} value={descEdit} maxLength={DESCRIPTION_MAX} disabled={busy} onChange={(e) => setDescEdit(e.target.value)} />
              <div className={ui.dialogActions}>
                <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => setDescEdit(null)}>
                  {t.cancel}
                </button>
                <button type="button" className={ui.button} disabled={busy} onClick={() => void saveDescription()}>
                  {t.save}
                </button>
              </div>
            </div>
          )}
        </div>

        <details className={ui.details} style={{ borderBottom: '1px solid var(--color-line)' }} open={!!attrEdit || undefined}>
          <summary style={{ color: 'var(--color-text)', minHeight: 52 }}>{t.info}</summary>
          <dl style={{ margin: '0 0 12px' }}>
            <div className={ui.tableRow}>
              <dt>{texts.sell.condition}</dt>
              <dd>{texts.conditions[item.condition]}</dd>
            </div>
            {item.attributes.map((a) => (
              <div key={a.key} className={ui.tableRow} style={attrEdit ? { alignItems: 'center' } : undefined}>
                <dt>{texts.attributes[a.key] ?? a.key}</dt>
                <dd style={attrEdit ? { flex: 1 } : undefined}>
                  {attrEdit ? (
                    <input
                      className={ui.input}
                      style={{ minHeight: 44 }}
                      aria-label={texts.attributes[a.key] ?? a.key}
                      value={attrEdit[a.key] ?? a.value ?? ''}
                      maxLength={255}
                      onChange={(e) => setAttrEdit({ ...attrEdit, [a.key]: e.target.value })}
                    />
                  ) : (
                    (a.value ?? <span style={{ color: 'var(--color-danger)' }}>{t.unconfirmed}</span>)
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {attrEdit ? (
            <div className={ui.dialogActions} style={{ marginBottom: 14 }}>
              <button type="button" className={ui.buttonOutline} disabled={busy} onClick={() => setAttrEdit(null)}>
                {t.cancel}
              </button>
              <button type="button" className={ui.button} disabled={busy} onClick={() => void saveAttrs()}>
                {t.save}
              </button>
            </div>
          ) : (
            !locked && (
              <button type="button" className={ui.buttonSmall} style={{ marginBottom: 14 }} onClick={() => setAttrEdit({})}>
                {texts.sell.edit}
              </button>
            )
          )}
          <div className={ui.fieldGroup} style={{ marginBottom: 14 }}>
            <ShippingFields
              method={item.shipping_method}
              payer={item.shipping_payer}
              disabled={locked || busy}
              onChange={(m, p) => void save({ shipping_method: m, shipping_payer: p }, { shipping_method: m, shipping_payer: p })}
            />
          </div>
          <p className={ui.note} style={{ fontSize: 12 }}>
            {t.knowledge}
          </p>
          <p className={ui.note} style={{ whiteSpace: 'pre-wrap', margin: '4px 0 14px' }}>
            {item.knowledge || t.knowledgeNone}
          </p>
        </details>

        <p className={error ? ui.error : ui.note} style={{ minHeight: '1.7em', marginTop: 8 }} role="status">
          {error || (saved ? t.saved : '')}
        </p>
        {item.status !== 'sold' && (
          <button type="button" className={ui.buttonText} data-tone="danger" disabled={busy} style={{ marginBottom: 24 }} onClick={() => void remove()}>
            {t.delete}
          </button>
        )}
      </section>
      {dialog}
    </div>
  )
}
