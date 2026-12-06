import { Link } from 'react-router'
import { getConversation, type ChatMessage } from '../api/conversations'
import { chatTime } from '../lib/format'
import { MESSAGE_MAX } from '../lib/replyAssist'
import { useResource } from '../lib/useResource'
import { useThread, type Thread } from '../lib/useThread'
import { texts } from '../texts'
import { Composer, Thinking } from './Chat'
import chat from './chat.module.css'
import { CloseIcon } from './icons'
import { InlineNotice } from './ui'
import ui from './ui.module.css'
import styles from './Thread.module.css'

const t = texts.messages

/** メッセージの吹き出し（<ol> の中に置く） */
export function MessageItems({ msgs }: { msgs: ChatMessage[] }) {
  return msgs.map((m) => (
    <li key={m.id} className={styles.msg} data-mine={m.mine}>
      <div className={styles.bubble}>{m.body}</div>
      <time className={styles.time} dateTime={m.created_at}>
        {chatTime(m.created_at)}
      </time>
    </li>
  ))
}

/** 一覧の中の小さな知らせ（読み込み中・まだメッセージがない） */
export function ThreadSystem({ children }: { children: string }) {
  return <li className={styles.system}>{children}</li>
}

/** 入力欄。上に、送れなかった理由と返信アシスト（AI の文案）を出す。inline は、ページの途中に置くとき */
export function ThreadComposer({ thread, inline, placeholder }: { thread: Thread; inline?: boolean; placeholder?: string }) {
  const { assist, dispatchAssist, blocked, sendError } = thread
  return (
    <Composer
      // 文案を押したら、入力欄を作り直して、その文を初めの文として入れる（書きかけの文は置き換わる）
      key={assist.draft.n}
      initialText={assist.draft.text}
      autoFocus={assist.draft.n > 0}
      maxLength={MESSAGE_MAX}
      placeholder={placeholder ?? t.placeholder}
      label={t.label}
      inline={inline}
      onSend={thread.send}
      above={
        <>
          {(blocked || sendError) && (
            <p className={chat.composerAlert} role="alert">
              {blocked || sendError}
            </p>
          )}
          {assist.error && (
            <p className={chat.composerAlert} role="alert">
              {assist.error}
            </p>
          )}
          {assist.status === 'closed' && (
            <div className={styles.assistBar}>
              <button type="button" className={styles.assistButton} onClick={() => void thread.askAssist()}>
                {t.assist.button}
              </button>
            </div>
          )}
          {assist.status === 'loading' && (
            <div className={styles.assistBar}>
              <Thinking>{t.assist.thinking}</Thinking>
            </div>
          )}
          {assist.status === 'open' && (
            <section className={styles.assist} aria-label={t.assist.title}>
              <div className={styles.assistHead}>
                <p className={styles.assistNote}>{t.assist.note}</p>
                <button type="button" className={ui.iconButton} aria-label={t.assist.close} onClick={() => dispatchAssist({ type: 'close' })}>
                  <CloseIcon />
                </button>
              </div>
              <ul className={styles.assistList}>
                {assist.suggestions.map((s) => (
                  <li key={s}>
                    <button type="button" className={styles.suggestion} aria-pressed={assist.draft.text === s} onClick={() => dispatchAssist({ type: 'pick', text: s })}>
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
              <p className={styles.assistHint}>{t.assist.pickHint}</p>
            </section>
          )}
        </>
      }
      below={<p className={chat.composerNote}>{t.rule}</p>}
    />
  )
}

/** 取引の画面の中に出す件数 */
const INLINE_MAX = 4

/**
 * 取引の画面の中のメッセージ欄。最新の数件のやりとりと、入力欄（返信アシストつき）。
 * 全体は、メッセージの画面で見る。
 */
export function InlineThread({
  cid,
  title,
  partner,
  placeholder,
  empty,
}: {
  cid: number
  title: string
  /** 相手の呼び名（「出品者」「購入者」）。DM の説明に使う */
  partner: string
  placeholder?: string
  /** まだメッセージがないときの一言（なければ「まだメッセージはありません」） */
  empty?: string
}) {
  const thread = useThread(cid)
  // 終わった会話（closed）には、入力欄を出さない。読めなければ、送ったときのエラーで分かる
  const stage = useResource(() => getConversation(cid), [cid]).data?.stage
  const { msgs, loadError } = thread
  const shown = msgs.slice(-INLINE_MAX)
  return (
    <section className={styles.inline} aria-label={title}>
      <div className={styles.inlineHead}>
        <h2 className={styles.inlineTitle}>
          {title}
          <span className={styles.dm}>{t.dm}</span>
        </h2>
        <Link to={`/messages/${cid}`} className={styles.inlineAll}>
          {msgs.length > shown.length ? t.inline.allCount(msgs.length) : t.inline.all} ›
        </Link>
      </div>
      <p className={styles.dmNote}>{t.dmNote(partner)}</p>
      {thread.pollError && <InlineNotice message={thread.pollError} />}
      {loadError && <InlineNotice message={loadError} onRetry={thread.retryFirst} />}
      {loadError === null && <p className={styles.inlineNote}>{texts.common.loading}</p>}
      {loadError === '' && msgs.length === 0 && <p className={styles.inlineNote}>{empty ?? t.none}</p>}
      {shown.length > 0 && (
        <ol className={styles.inlineList}>
          <MessageItems msgs={shown} />
        </ol>
      )}
      {stage === 'closed' ? (
        <p className={styles.inlineNote} role="status">
          {t.closed}
        </p>
      ) : (
        <ThreadComposer thread={thread} inline placeholder={placeholder} />
      )}
    </section>
  )
}
