import type { Category } from '../api/items'
import { texts } from '../texts'
import ui from './ui.module.css'
import { trPath } from '../lib/tr'

const t = texts.category

type Props = {
  categories: Category[]
  value: number | null
  onChange: (id: number | null) => void
  /** 探しもの用。中分類などで止めて「すべて」を選べる（出品は子のない分類まで選ぶ） */
  allowParent?: boolean
  'aria-label'?: string
}

/** 大分類 > 中分類 > 小分類 を順に選ぶ。選んだ分類に子があれば、次の段の欄が出る。 */
export function CategorySelect({ categories, value, onChange, allowParent = false, ...rest }: Props) {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const childrenOf = (id: number | null) => categories.filter((c) => c.parent_id === id)

  // 選んでいる分類から大分類までたどる
  const chain: Category[] = []
  for (let cur = value != null ? byId.get(value) : undefined; cur; cur = cur.parent_id != null ? byId.get(cur.parent_id) : undefined) {
    chain.unshift(cur)
  }

  const levels: { parent: Category | null; options: Category[]; selected: Category | undefined }[] = [
    { parent: null, options: childrenOf(null), selected: chain[0] },
  ]
  chain.forEach((c, i) => {
    const kids = childrenOf(c.id)
    if (kids.length > 0) levels.push({ parent: c, options: kids, selected: chain[i + 1] })
  })

  return (
    <div className={ui.categorySelect} role="group" aria-label={rest['aria-label'] ?? t.label}>
      {levels.map(({ parent, options, selected }, i) => (
        <select
          key={parent?.id ?? 'root'}
          className={ui.select}
          aria-label={t.levels[i] ?? t.label}
          value={selected?.id ?? ''}
          onChange={(e) => {
            const id = Number(e.target.value)
            onChange(id ? id : (parent?.id ?? null))
          }}
        >
          <option value="">{parent && allowParent ? t.all(trPath(parent.name)) : t.choose(t.levels[i] ?? t.label)}</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {trPath(c.name)}
            </option>
          ))}
        </select>
      ))}
    </div>
  )
}

