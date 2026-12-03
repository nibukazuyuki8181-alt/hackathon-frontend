import type { Criterion } from '../api/intents'
import { texts } from '../texts'

/** 条件1つを「最大出力(W)：65 以上」の形にする */
export function criterionText(c: Criterion): string {
  if (c.key === 'custom' && c.label === texts.intents.freeLabel) return c.value
  const name = c.key === 'custom' ? c.label : texts.attributes[c.key]
  return `${name ?? c.key}${texts.common.colon}${c.value}${texts.intents.ops[c.op]}`
}
