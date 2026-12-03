import type { StreetEvent } from '../api/home'
import { texts } from '../texts'
import { trPath } from './tr'

/** 足あとの1行の文（商品が主語） */
export function ashiatoText(e: StreetEvent): string {
  const t = texts.ashiato
  return t.say[e.kind](e.category ? trPath(e.category) : t.something)
}
