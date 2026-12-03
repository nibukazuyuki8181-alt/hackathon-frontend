import type { Criterion } from '../api/intents'
import { texts } from '../texts/ja'

/** 条件1つを「最大出力(W)：65 以上」の形にする */
export function criterionText(c: Criterion): string {
  return `${texts.attributes[c.key] ?? c.key}：${c.value}${texts.intents.ops[c.op]}`
}
