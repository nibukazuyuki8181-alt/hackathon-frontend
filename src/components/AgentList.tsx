import { Link } from 'react-router'
import type { AgentCard } from '../lib/agentCards'
import { dateTime, yen } from '../lib/format'
import { texts } from '../texts'
import { ChevronIcon } from './icons'
import ui from './ui.module.css'
import styles from './AgentList.module.css'

const t = texts.agent

/** 商品の写真の小さな四角（売る側だけ）。写真がなければ地の色だけ */
function Pic({ url, className }: { url: string | null; className: string }) {
  return url ? <img className={className} src={url} alt="" /> : <span className={className} aria-hidden="true" />
}

/** やることのカードの1行の説明（金額や期限）。例: 「¥18,000 でまとまりました・12月8日 0:40 まで」 */
function todoText(c: AgentCard): string {
  // 金額がまとまった商品がある探しもの: 件数だけ（金額と期限は、開いた先の候補ごとに出す）
  if (c.status === 'matched') return t.found(c.matchedCount)
  const what = t.todo[c.status]?.(c.price != null ? yen(c.price) : '') ?? t.todoOther
  return [what, c.deadline ? t.deadline(dateTime(c.deadline)) : ''].filter(Boolean).join(texts.common.sep)
}

/** 「やること」の1枚。名前、1行の説明、右にボタン。カード全体が、その手続きの画面へのリンク */
export function TodoCard({ card }: { card: AgentCard }) {
  return (
    <Link to={card.link} className={styles.todo}>
      {card.side === 'sell' && <Pic url={card.imageUrl} className={styles.todoPic} />}
      <span className={styles.todoText}>
        <span className={styles.todoName}>{card.title}</span>
        <span className={styles.todoSub}>{todoText(card)}</span>
      </span>
      <span className={styles.todoGo}>{t.turn[card.turnKind ?? ''] ?? t.turnOther}</span>
    </Link>
  )
}

/** 売る側の相談中の行に出す、人数の文（金額は出さない）。例: 「1人と金額がまとまっています・2人と金額を相談中」。人数が分からなければ空 */
function peopleText(card: Pick<AgentCard, 'side' | 'group' | 'matchedCount' | 'negotiatingCount'>): string {
  if (card.side !== 'sell' || card.group !== 'negotiating') return ''
  return [card.matchedCount > 0 ? t.people.matched(card.matchedCount) : '', card.negotiatingCount > 0 ? t.people.negotiating(card.negotiatingCount) : ''].filter(Boolean).join(texts.common.sep)
}

/** 一覧の1行。名前と状態の一言だけ（売る側は左に小さな写真）。押すと詳細を開く。売る側の相談中は、名前の下に人数を出す */
export function StatusRow({ card }: { card: AgentCard }) {
  const people = peopleText(card)
  return (
    <Link to={card.link} className={styles.row}>
      {card.side === 'sell' && <Pic url={card.imageUrl} className={styles.rowPic} />}
      <span className={styles.rowText}>
        <span className={styles.rowName}>{card.title}</span>
        {people && <span className={styles.rowSub}>{people}</span>}
      </span>
      {card.hasRequest ? <span className={ui.pill}>{t.hasRequest}</span> : !people && <span className={styles.rowStatus}>{t.row[card.side]?.[card.status] ?? t.row.other}</span>}
      <span className={styles.rowChevron}>
        <ChevronIcon />
      </span>
    </Link>
  )
}
