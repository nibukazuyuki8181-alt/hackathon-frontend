import type { Criterion } from '../api/intents'
import { texts } from '../texts'

/** 条件1つを「最大出力(W)：65 以上」の形にする */
export function criterionText(c: Criterion): string {
  if (c.key === 'custom' && c.label === texts.want.freeLabel) return c.value
  const name = c.key === 'custom' ? c.label : texts.attributes[c.key]
  return `${name ?? c.key}${texts.common.colon}${c.value}${texts.want.ops[c.op] ?? ''}`
}

/** 条件の並びを「iPad・画面のひびなし」の形にする。なければ「なし」 */
export function criteriaText(list: Criterion[]): string {
  return list.length ? list.map(criterionText).join(texts.common.sep) : texts.want.none
}
