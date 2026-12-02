import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getItem } from '../api/items'
import { AgentPath } from '../components/agent/Agent'
import ui from '../components/ui.module.css'
import { texts } from '../texts/ja'

const t = texts.listed

/** 出品の完了。商品が点線の道を歩いて、買い手を探しに出かける */
export function ListedPage() {
  const { id } = useParams()
  const [name, setName] = useState('')
  const [image, setImage] = useState('')

  useEffect(() => {
    getItem(Number(id)).then(
      (it) => {
        setName(it.name)
        setImage(it.image_url)
      },
      () => setName(texts.items.title),
    )
  }, [id])

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '48px var(--gutter) 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32, textAlign: 'center' }}>
      {image && <img src={image} alt="" style={{ width: 120, height: 120, objectFit: 'cover' }} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <p style={{ margin: 0, fontSize: 10, letterSpacing: '0.4em', color: 'var(--color-text-sub)' }}>{t.title}</p>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontWeight: 300, fontSize: 21, lineHeight: 1.9, letterSpacing: '0.12em', whiteSpace: 'pre-line' }}>
          {name && t.headline(name)}
        </h1>
      </div>
      <AgentPath mode="out" label={t.walking} />
      <p style={{ margin: 0, fontSize: 12, lineHeight: 2.2, letterSpacing: '0.06em', color: 'var(--color-text-sub)' }}>{t.body}</p>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Link to="/" className={ui.buttonOutline}>
          {t.toHome}
        </Link>
        <Link to={`/items/${id}`} className={ui.row} style={{ justifyContent: 'center', borderBottom: 'none', fontSize: 12 }}>
          {t.toItem}
        </Link>
      </div>
    </div>
  )
}
