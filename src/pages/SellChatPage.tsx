import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { createItem, getCategories, restrictionOf, type Category, type Condition, type ImageKind, type SellQuestion } from '../api/items'
import { CategorySelect } from '../components/CategorySelect'
import { AgentSay, ChatLog, Composer, SayActions, UserSay } from '../components/Chat'
import { ReadingSteps } from '../components/ReadingSteps'
import chat from '../components/chat.module.css'
import { CloseIcon, PlusIcon } from '../components/icons'
import { Alert, AppHeader, InlineNotice } from '../components/ui'
import ui from '../components/ui.module.css'
import { yen } from '../lib/format'
import { takeFiles } from '../lib/handoff'
import { isValidPrice, parsePrice } from '../lib/price'
import { currentQuestion, DESCRIPTION_MAX, initialSell, listingDescription, NO_RETURN_CLAUSE, PERSONAL_INFO, sellReducer, unknownAttr, type SellAction, type SellContext, type SellState } from '../lib/sellFlow'
import { tr } from '../lib/tr'
import { MAX_PHOTOS, useListingDraft, type Photo } from '../lib/useListingDraft'
import { texts } from '../texts'
import { SellConfirm } from './SellConfirm'

const t = texts.sell
const KINDS: ImageKind[] = ['main', 'label', 'damage', 'accessory']
const CONDITIONS = Object.keys(texts.conditions) as Condition[]
/** どのカテゴリにもある項目 */
const COMMON_KEYS = ['damage', 'accessories']

/**
 * 出品の対話。決まった手順（lib/sellFlow.ts）で進む。履歴は残さない。
 * 写真 → 読み取り中 → 読み取った項目（細かい項目は畳む）→ 足りないことを1つずつ聞く（傷や汚れは必須。答えが決まった問いは押すだけで答えられる）
 * →「これ以上なら売る」金額 →「確認へ進む」→ 出品の確認
 */
export function SellChatPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [state, dispatch] = useReducer(sellReducer, undefined, () => initialSell({ categoryId: Number(params.get('category')) || null }))
  const draft = useListingDraft(dispatch)
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryError, setCategoryError] = useState('')

  const fetchCategories = () => getCategories().then(setCategories, (e: unknown) => setCategoryError(errorMessage(e)))
  useEffect(() => {
    void fetchCategories()
  }, [])
  const loadCategories = () => {
    setCategoryError('')
    void fetchCategories()
  }

  // ホームで写真を選んで来たときは、その写真から始める（1回だけ）
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const files = takeFiles()
    if (files.length) void draft.pick('main', files, '')
    // 開いたときに1回だけ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { form } = state
  const category = categories.find((c) => c.id === form.categoryId) ?? null
  const keys = useMemo(() => [...new Set([...(category?.attribute_keys ?? []), ...COMMON_KEYS])], [category])
  const ctx: SellContext = { hasMainPhoto: draft.hasMainPhoto, uploading: draft.uploading, leafCategory: !!category?.leaf }

  const submit = async () => {
    const next = sellReducer(state, { type: 'submit', ctx })
    dispatch({ type: 'submit', ctx })
    if (next.step !== 'submitting' || !form.categoryId) return
    try {
      const item = await createItem({
        image_ids: draft.imageIds,
        category_id: form.categoryId,
        name: form.name.trim(),
        condition: form.condition,
        // 「商品の説明」（AI が作り、出品者が直した文）を載せる。欄が空なら、出品者が書いた文
        description: listingDescription(form),
        attributes: keys.map((k) => form.attrs[k] ?? unknownAttr(k)),
        min_price: parsePrice(form.minPrice) ?? 0,
        negotiation_style: form.style,
        shipping_method: form.shipMethod,
        shipping_payer: form.shipPayer,
        ...(next.restriction?.level === 'confirm' ? { restriction_confirmed: true } : {}),
      })
      navigate(`/items/${item.id}`, { replace: true })
    } catch (e) {
      dispatch({ type: 'submitFailed', message: errorMessage(e), restriction: e instanceof ApiError ? restrictionOf(e.data) : null })
    }
  }

  if (state.step === 'confirm' || state.step === 'submitting')
    return (
      <SellConfirm
        state={state}
        dispatch={dispatch}
        ctx={ctx}
        photoUrl={draft.photos.find((p) => p.kind === 'main')?.previewUrl}
        unconfirmed={keys.filter((k) => !form.attrs[k]?.value)}
        onSubmit={() => void submit()}
      />
    )

  const blocked = state.restriction?.level === 'block' ? state.restriction : null
  const noReturn = blocked?.code === NO_RETURN_CLAUSE
  const showForm = state.step === 'details' && (state.read === 'ok' || state.manual) && (!blocked || noReturn)
  const warnMultiple = state.multiple && !state.accepted.includes('multiple')
  const warnPersonal = state.restriction?.code === PERSONAL_INFO && !state.accepted.includes(PERSONAL_INFO)
  const priceOk = isValidPrice(parsePrice(form.minPrice))
  const error = state.error
  const errorText = !error ? '' : error.code === 'api' ? error.message : t.problems[error.code]
  const question = currentQuestion(state)
  // 聞き終えた問い（答えたもの・飛ばしたもの）。表で直して値が入った問いは、聞いていないので出さない
  const answered = state.questions.filter((q) => q.key in state.answers && q !== question && (state.answers[q.key] === '' || form.attrs[q.key]?.value))
  const asking = showForm && !blocked && !warnMultiple && !warnPersonal

  return (
    <div className={ui.page}>
      <AppHeader title={t.title} back />
      {categoryError && <InlineNotice message={categoryError} onRetry={loadCategories} />}
      <ChatLog watch={`${state.step}/${state.read}/${draft.photos.length}/${state.restriction?.code}/${priceOk}/${errorText}/${question?.key}/${answered.length}`}>
        {draft.photos.length === 0 && (
          <AgentSay>
            <p>{t.intro}</p>
            <p className={chat.small}>{t.introNote}</p>
            <SayActions>
              <FileButton className={ui.button} kind="main" onPick={(k, f) => void draft.pick(k, f, form.description)}>
                {t.pick}
              </FileButton>
            </SayActions>
            {draft.photoError && (
              <p className={ui.error} role="alert">
                {draft.photoError}
              </p>
            )}
          </AgentSay>
        )}

        {draft.photos.length > 0 && (
          <UserSay before={<PhotoTiles photos={draft.photos} onRemove={(id) => draft.remove(id, form.description)} />}>{t.userSay}</UserSay>
        )}
        {draft.photos.length > 0 && draft.photoError && (
          <p className={ui.error} role="alert">
            {draft.photoError}
          </p>
        )}

        {(state.step === 'reading' || (draft.uploading && state.read === 'none')) && (
          <AgentSay>
            <ReadingSteps uploading={draft.uploading && state.step !== 'reading'} />
          </AgentSay>
        )}

        {state.step === 'details' && state.read === 'failed' && !state.manual && (
          <AgentSay>
            <p role="alert">{t.readFailed}</p>
            <SayActions>
              <button type="button" className={ui.button} onClick={() => draft.analyze(form.description)}>
                {t.retry}
              </button>
              <button type="button" className={ui.buttonOutline} onClick={() => dispatch({ type: 'chooseManual' })}>
                {t.manual}
              </button>
            </SayActions>
          </AgentSay>
        )}

        {state.step === 'details' && state.read === 'ok' && state.readError && (
          <AgentSay>
            <p role="alert">{state.readError}</p>
            <SayActions>
              <button type="button" className={ui.buttonOutline} onClick={() => draft.analyze(form.description)}>
                {t.retry}
              </button>
            </SayActions>
          </AgentSay>
        )}

        {state.step === 'details' && blocked && (
          <AgentSay>
            <Alert title={t.blockedTitle}>
              <span>
                {blocked.label && <b>{blocked.label}</b>}
                {blocked.label && texts.common.colon}
                {blocked.message || t.blockedFallback}
              </span>
              <Link to="/help/restrictions">{t.seeRestrictions}</Link>
            </Alert>
            {noReturn ? (
              // 出品に載るほうの文を直す（「商品の説明」があればそれ、なければ出品者が書いた文）
              form.listing.trim() ? (
                <label className={ui.field}>
                  {t.listing}
                  <textarea className={ui.textarea} value={form.listing} maxLength={DESCRIPTION_MAX} onChange={(e) => dispatch({ type: 'edit', field: 'listing', value: e.target.value })} />
                </label>
              ) : (
                <label className={ui.field}>
                  {t.description}
                  <textarea className={ui.textarea} value={form.description} maxLength={DESCRIPTION_MAX} onChange={(e) => dispatch({ type: 'edit', field: 'description', value: e.target.value })} />
                </label>
              )
            ) : (
              <SayActions>
                <button type="button" className={ui.buttonOutline} onClick={draft.clear}>
                  {t.tryOther}
                </button>
              </SayActions>
            )}
          </AgentSay>
        )}

        {showForm && !blocked && (
          <>
            <AgentSay>
              <p>{state.read === 'ok' ? t.readLead : t.manualLead}</p>
              <DetailsCard state={state} dispatch={dispatch} categories={categories} keys={keys} />
              {state.photoHint && <p className={chat.small}>{state.photoHint}</p>}
              {state.restriction?.level === 'confirm' && state.restriction.code !== PERSONAL_INFO && (
                <Alert title={t.confirmNoticeTitle}>
                  <span>
                    {state.restriction.label && <b>{state.restriction.label}</b>}
                    {state.restriction.label && texts.common.colon}
                    {state.restriction.ask || state.restriction.message}
                  </span>
                </Alert>
              )}
            </AgentSay>

            {warnMultiple && (
              <AgentSay>
                <p>{t.multiple}</p>
                <Retake onRetake={draft.clear} onKeep={() => dispatch({ type: 'accept', what: 'multiple' })} />
              </AgentSay>
            )}
            {warnPersonal && (
              <AgentSay>
                <p>{state.restriction?.ask || state.restriction?.message || t.personalInfo}</p>
                <Retake onRetake={draft.clear} onKeep={() => dispatch({ type: 'accept', what: PERSONAL_INFO })} />
              </AgentSay>
            )}

            {asking &&
              answered.map((q) => (
                <QuestionAnswer key={q.key} question={q} answer={form.attrs[q.key]?.value ?? ''} />
              ))}
            {asking && question && <QuestionSay question={question} dispatch={dispatch} />}

            {asking && !question && (
              <AgentSay>
                <p>{t.askPrice}</p>
                <label className={ui.field}>
                  <span className={ui.visuallyHidden}>{t.minPrice}</span>
                  <span className={ui.priceBox}>
                    ¥
                    <input
                      inputMode="numeric"
                      placeholder="5,000"
                      value={form.minPrice}
                      aria-invalid={error?.code === 'needPrice'}
                      onChange={(e) => dispatch({ type: 'edit', field: 'minPrice', value: e.target.value })}
                    />
                  </span>
                </label>
              </AgentSay>
            )}

            {asking && !question && (priceOk || error) && (
              <AgentSay>
                <div className={ui.cardOutline}>
                  <div className={chat.small}>{t.summaryLead}</div>
                  <div style={{ fontWeight: 700 }}>{form.name || t.name}</div>
                  <div className={ui.tableRow} style={{ padding: 0, border: 'none' }}>
                    <span className={ui.tableKey}>{t.minPrice}</span>
                    <span className={ui.priceMid}>{priceOk ? yen(parsePrice(form.minPrice) ?? 0) : '—'}</span>
                  </div>
                  <div className={ui.tableRow} style={{ padding: 0, border: 'none' }}>
                    <span className={ui.tableKey}>{texts.attributes.damage}</span>
                    <span className={ui.tableValue} style={{ fontSize: 13 }}>
                      {tr(form.attrs.damage?.value ?? '') || t.unconfirmed}
                    </span>
                  </div>
                  <div className={ui.tableRow} style={{ padding: 0, border: 'none' }}>
                    <span className={ui.tableKey}>{texts.attributes.accessories}</span>
                    <span className={ui.tableValue} style={{ fontSize: 13 }}>
                      {tr(form.attrs.accessories?.value ?? '') || t.unconfirmed}
                    </span>
                  </div>
                  <p className={ui.note} style={{ fontSize: 12 }}>
                    {t.summaryNote(form.name || t.thisItem)}
                  </p>
                  {errorText && (
                    <p className={ui.error} role="alert">
                      {errorText}
                    </p>
                  )}
                  <button type="button" className={ui.button} style={{ minHeight: 46 }} disabled={draft.uploading} onClick={() => dispatch({ type: 'proceed', ctx })}>
                    {t.proceed}
                  </button>
                </div>
              </AgentSay>
            )}
          </>
        )}
      </ChatLog>

      {draft.photos.length > 0 && state.step !== 'photos' && (
        <Composer
          placeholder={question && asking ? t.answerPlaceholder : t.composer}
          label={t.composerLabel}
          maxLength={500}
          disabled={state.step !== 'details' || draft.uploading}
          left={<AddPhoto disabled={draft.photos.length >= MAX_PHOTOS} onPick={(k, f) => void draft.pick(k, f, form.description)} />}
          onSend={(text) => {
            // 問いに答えている途中なら、書いた文をその答えにする（読み取り直さない）
            if (question && asking) {
              dispatch({ type: 'answer', key: question.key, value: text })
              return
            }
            // 書いた文は説明に足して、読み取り直す（手で直した項目はそのまま）
            const next = sellReducer(state, { type: 'addNote', text })
            dispatch({ type: 'addNote', text })
            draft.analyze(next.form.description)
          }}
        />
      )}
    </div>
  )
}

/** 問いの文。傷や汚れ・付属品は決まった文、ほかは項目の名前から作る */
const askText = (key: string) => (key === 'damage' ? t.askDamage : key === 'accessories' ? t.askAccessories : t.askAttr(texts.attributes[key] ?? key))

/** 聞き終えた問いと、その答え（「わからない」で飛ばしたときはそう出す） */
function QuestionAnswer({ question, answer }: { question: SellQuestion; answer: string }) {
  return (
    <>
      <AgentSay>
        <p>{askText(question.key)}</p>
      </AgentSay>
      <UserSay>{answer ? tr(answer) : t.skip}</UserSay>
    </>
  )
}

/**
 * いま聞いている問い。選択肢があれば、押すだけで答えられるボタンを並べる（下の欄に書いても答えられる）。
 * 必ず要る項目でなければ「わからない」で飛ばせる。
 */
function QuestionSay({ question, dispatch }: { question: SellQuestion; dispatch: (a: SellAction) => void }) {
  const label = texts.attributes[question.key] ?? question.key
  const skippable = !question.required
  return (
    <AgentSay>
      <p>{askText(question.key)}</p>
      {(question.choices.length > 0 || skippable) && (
        <div role="group" aria-label={t.choicesLabel(label)} className={chat.choices}>
          {question.choices.map((c) => (
            <button key={c.value} type="button" className={chat.choice} onClick={() => dispatch({ type: 'answer', key: question.key, value: c.value, condition: c.condition })}>
              {tr(c.value)}
            </button>
          ))}
          {skippable && (
            <button type="button" className={chat.choice} data-quiet onClick={() => dispatch({ type: 'skipQuestion', key: question.key })}>
              {t.skip}
            </button>
          )}
        </div>
      )}
      <p className={chat.small}>{question.choices.length > 0 ? t.otherAnswer : t.typeAnswer}</p>
    </AgentSay>
  )
}

function Retake({ onRetake, onKeep }: { onRetake: () => void; onKeep: () => void }) {
  return (
    <SayActions>
      <button type="button" className={ui.button} onClick={onRetake}>
        {t.retake}
      </button>
      <button type="button" className={ui.buttonOutline} onClick={onKeep}>
        {t.keep}
      </button>
    </SayActions>
  )
}

/** 写真を選ぶボタン（見た目はボタン、中身はファイルの入力） */
function FileButton({ kind, onPick, className, children }: { kind: ImageKind; onPick: (kind: ImageKind, files: File[]) => void; className: string; children: ReactNode }) {
  return (
    <label className={className} style={{ position: 'relative', cursor: 'pointer' }}>
      {children}
      <input
        type="file"
        accept="image/*"
        multiple
        aria-label={`${t.photoAdd}${texts.common.colon}${t.photoKinds[kind]}`}
        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (files.length) onPick(kind, files)
        }}
      />
    </label>
  )
}

/** 入力欄の左の「＋」。押すと写真の種類が並び、選んだ種類の写真を足せる */
function AddPhoto({ disabled, onPick }: { disabled: boolean; onPick: (kind: ImageKind, files: File[]) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={ui.iconButton} aria-label={t.photoAdd} aria-expanded={open} disabled={disabled} onClick={() => setOpen((v) => !v)}>
        <PlusIcon />
      </button>
      {open && (
        <div role="group" aria-label={t.photoKind} style={{ position: 'absolute', left: 16, right: 16, bottom: '100%', display: 'flex', flexWrap: 'wrap', gap: 6, padding: '10px 0', background: 'var(--color-bg)' }}>
          {KINDS.map((k) => (
            <FileButton
              key={k}
              kind={k}
              className={ui.buttonSmall}
              onPick={(kind, files) => {
                setOpen(false)
                onPick(kind, files)
              }}
            >
              {t.photoKinds[k]}
            </FileButton>
          ))}
        </div>
      )}
    </>
  )
}

function PhotoTiles({ photos, onRemove }: { photos: Photo[]; onRemove: (localId: string) => void }) {
  return (
    <div className={chat.photos}>
      {photos.map((p) => (
        <div key={p.localId} className={chat.photo}>
          <img src={p.previewUrl} alt={t.photoKinds[p.kind]} />
          <span className={chat.photoKind} style={{ height: 'auto', padding: '4px 8px' }}>
            {t.photoKinds[p.kind]}
          </span>
          {p.uploading ? (
            <span className={chat.photoBusy}>{t.photoUploading}</span>
          ) : (
            <button type="button" className={chat.photoRemove} aria-label={texts.common.removeOf(t.photoKinds[p.kind], t.photoRemove)} onClick={() => onRemove(p.localId)}>
              <span>
                <CloseIcon size={12} />
              </span>
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

type RowKey = 'name' | 'condition' | 'category' | `attr:${string}` | null

/** 読み取った項目の表。行を押すと、その行を直せる。細かい項目は「ほか◯項目」に畳む */
function DetailsCard({ state, dispatch, categories, keys }: { state: SellState; dispatch: (a: SellAction) => void; categories: Category[]; keys: string[] }) {
  const [editing, setEditing] = useState<RowKey>(state.manual ? 'name' : null)
  const [more, setMore] = useState(state.manual)
  const { form } = state
  const category = categories.find((c) => c.id === form.categoryId)
  const others = keys.filter((k) => k !== 'accessories' && k !== 'damage')
  const toggle = (k: RowKey) => setEditing((e) => (e === k ? null : k))

  const row = (k: Exclude<RowKey, null>, label: string, value: string, editor: ReactNode) => (
    <div key={k}>
      <button type="button" className={chat.editRow} aria-expanded={editing === k} onClick={() => toggle(k)}>
        <span className={chat.editKey}>{label}</span>
        <span className={chat.editValue} data-missing={!value}>
          {value || t.unconfirmed}
        </span>
      </button>
      {editing === k && <div className={chat.editor}>{editor}</div>}
    </div>
  )
  const attrRow = (key: string) =>
    row(
      `attr:${key}`,
      texts.attributes[key] ?? key,
      tr(form.attrs[key]?.value ?? ''),
      <input className={ui.input} aria-label={texts.attributes[key] ?? key} value={form.attrs[key]?.value ?? ''} maxLength={255} onChange={(e) => dispatch({ type: 'editAttr', key, value: e.target.value })} />,
    )

  return (
    <div className={ui.table}>
      {row(
        'name',
        t.name,
        form.name,
        <input className={ui.input} aria-label={t.name} value={form.name} maxLength={100} onChange={(e) => dispatch({ type: 'edit', field: 'name', value: e.target.value })} />,
      )}
      {row(
        'condition',
        t.condition,
        texts.conditions[form.condition],
        <select className={ui.select} aria-label={t.condition} value={form.condition} onChange={(e) => dispatch({ type: 'edit', field: 'condition', value: e.target.value })}>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {texts.conditions[c]}
            </option>
          ))}
        </select>,
      )}
      {attrRow('damage')}
      {attrRow('accessories')}
      {/* カテゴリが決まっていない・いちばん細かい分類でないときは、畳まずに出す */}
      {(more || !category?.leaf) &&
        row('category', t.category, category?.leaf ? category.name : '', <CategorySelect categories={categories} value={form.categoryId} onChange={(id) => dispatch({ type: 'setCategory', id })} />)}
      {more && others.map(attrRow)}
      {more && (
        <label className={ui.field} style={{ padding: '10px 0' }}>
          {t.description}
          <textarea className={ui.textarea} value={form.description} maxLength={2000} onChange={(e) => dispatch({ type: 'edit', field: 'description', value: e.target.value })} />
        </label>
      )}
      {!more && (
        <button type="button" className={chat.editRow} style={{ color: 'var(--color-text-sub)', fontSize: 13 }} onClick={() => setMore(true)}>
          <span>{t.others(others.length + 2, [...others.slice(0, 2).map((k) => texts.attributes[k] ?? k), t.category].join(texts.common.sep))}</span>
          <span>›</span>
        </button>
      )}
    </div>
  )
}
