import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAgent } from '../agent/AgentContext'
import type { AgentNotice } from '../api/agent'
import { markAllRead } from '../api/notifications'
import { AgentLoading } from '../components/agent/Agent'
import { AppHeader, Empty, ErrorState } from '../components/ui'
import ui from '../components/ui.module.css'
import { noticeLink } from '../lib/agentLinks'
import { chatTime } from '../lib/format'
import { texts } from '../texts'
import styles from './NotificationsPage.module.css'

const t = texts.notifications
const a = texts.agent

/**
 * お知らせ。GET /me/agent の notices（未読。新しい順、最大10件）を並べる。
 * 既読にするのは、この画面を開いたときだけ（POST /notifications/read）。
 * 既読にすると次の読み直しで notices から消えるので、開いている間は、出したものを手元に残して表示を続ける。
 */
export function NotificationsPage() {
  const { data, error, reload } = useAgent()
  const [shown, setShown] = useState<AgentNotice[]>([])
  const marked = useRef(new Set<number>())
  const incoming = data?.notices

  useEffect(() => {
    if (!incoming || incoming.length === 0) return
    const fresh = incoming.filter((n) => !marked.current.has(n.id))
    if (fresh.length === 0) return
    fresh.forEach((n) => marked.current.add(n.id))
    setShown((prev) => [...fresh, ...prev].sort((x, y) => y.id - x.id))
    // 既読にできたら、右上の数を消すために読み直す。できなければ、次に開いたときにまた出るだけ
    markAllRead().then(
      () => void reload(),
      () => fresh.forEach((n) => marked.current.delete(n.id)),
    )
  }, [incoming, reload])

  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back />
      {!data && (error ? <ErrorState message={error} onRetry={() => void reload()} /> : <AgentLoading label={texts.common.loading} />)}
      {data && shown.length === 0 && <Empty>{t.empty}</Empty>}
      {shown.length > 0 && (
        <ul className={styles.list}>
          {shown.map((n) => {
            const def = a.noticeTypes[n.type]
            const sub = def?.sub || (n.type === 'message' || !def ? n.title : '')
            return (
              <li key={n.id}>
                <Link to={noticeLink(n)} className={styles.row}>
                  <span className={styles.body}>
                    {def ? def.text(n.title) : a.noticeOther}
                    {sub && <small>{sub}</small>}
                  </span>
                  <time className={styles.time} dateTime={n.created_at}>
                    {chatTime(n.created_at)}
                  </time>
                  <span className={styles.chevron} aria-hidden="true">
                    ›
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
