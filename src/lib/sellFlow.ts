/**
 * 出品の対話の手順（決まった順に進む。自由な会話ではない）。
 * 写真 → 読み取り中 → 読み取った項目と足りないこと → 確認へ進む → 出品の確認（同意）→ 出品
 * 純粋な処理にして、テストで確かめる（sellFlow.test.ts）。写真の送信と通信は useListingDraft と画面の側で行う。
 */
import type { AnalyzeResult, Attribute, Condition, NegotiationStyle, Restriction } from '../api/items'
import type { ShippingMethod, ShippingPayer } from '../api/trade'
import { formatPriceInput, isValidPrice, parsePrice } from './price'

export type SellStep = 'photos' | 'reading' | 'details' | 'confirm' | 'submitting'

export type SellForm = {
  name: string
  categoryId: number | null
  condition: Condition
  attrs: Record<string, Attribute>
  /** 出品者が書いた文（読み取りに渡す。下の欄に書いた文もここに足す） */
  description: string
  /** 出品に載せる「商品の説明」。AI が作った文が入り、出品者が直せる。空なら description を載せる */
  listing: string
  /** 「これ以上なら売る」（入力欄の文字。必須） */
  minPrice: string
  style: NegotiationStyle
  shipMethod: ShippingMethod
  shipPayer: ShippingPayer
}

export type SellProblem = 'uploading' | 'reading' | 'blocked' | 'needPhoto' | 'needName' | 'needCategory' | 'needPrice' | 'needAgree' | 'needRestrictionConfirm'
export type SellError = { code: SellProblem } | { code: 'api'; message: string }

export type SellState = {
  step: SellStep
  form: SellForm
  /** 出品者が手で直した項目（読み取りで上書きしない）。'name' 'category' 'condition' 'listing' と項目のキー */
  edited: string[]
  /** 読み取りの結果。none: まだ / ok: 読めた / failed: 読めなかった */
  read: 'none' | 'ok' | 'failed'
  readError: string
  /** 読み取れなかったあと「手で入力する」を選んだ */
  manual: boolean
  /** 出品できない（block）・確かめてから出品（confirm）の判定。制限なしは null */
  restriction: Restriction | null
  /** 写真に商品が複数写っている */
  multiple: boolean
  /** 「このまま続ける」を選んだ注意（'multiple' 'personal_info'） */
  accepted: string[]
  missingKeys: string[]
  photoHint: string
  /** 「商品の説明」に、AI が作った文を入れた */
  listingByAi: boolean
  /** 「確認なしで売れる」ことへの同意 */
  agreed: boolean
  /** 「確かめてから出品」の注意を確かめた */
  restrictionConfirmed: boolean
  error: SellError | null
}

export type SellAction =
  | { type: 'photosChanged'; count: number }
  | { type: 'readStarted' }
  | { type: 'readDone'; result: AnalyzeResult }
  | { type: 'readFailed'; message: string }
  | { type: 'chooseManual' }
  | { type: 'edit'; field: 'name' | 'condition' | 'description' | 'listing' | 'minPrice' | 'style'; value: string }
  | { type: 'setCategory'; id: number | null }
  | { type: 'setShipping'; method: ShippingMethod; payer: ShippingPayer }
  | { type: 'editAttr'; key: string; value: string }
  | { type: 'addNote'; text: string }
  | { type: 'accept'; what: 'multiple' | 'personal_info' }
  | { type: 'proceed'; ctx: SellContext }
  | { type: 'back' }
  | { type: 'setAgreed'; value: boolean }
  | { type: 'setRestrictionConfirmed'; value: boolean }
  | { type: 'submit'; ctx: SellContext }
  | { type: 'submitFailed'; message: string; restriction?: Restriction | null }

/** reducer の外にある事情（写真の送信の状況と、選んだカテゴリがいちばん細かい分類か） */
export type SellContext = { hasMainPhoto: boolean; uploading: boolean; leafCategory: boolean }

export const DESCRIPTION_MAX = 2000
/** 説明に「返品不可」などが書かれているときの判定の code（取引の安全のルール S8） */
export const NO_RETURN_CLAUSE = 'no_return_clause'
/** 個人情報が写っている写真の判定の code */
export const PERSONAL_INFO = 'personal_info'

export const unknownAttr = (key: string): Attribute => ({ key, value: null, verification_status: 'unknown', source: null })

export function initialSell(init: Partial<Pick<SellForm, 'categoryId' | 'style'>> = {}): SellState {
  return {
    step: 'photos',
    form: {
      name: '',
      categoryId: init.categoryId ?? null,
      condition: 'good',
      attrs: {},
      description: '',
      listing: '',
      minPrice: '',
      style: init.style ?? 'balanced',
      shipMethod: 'undecided',
      shipPayer: 'seller',
    },
    edited: init.categoryId ? ['category'] : [],
    read: 'none',
    readError: '',
    manual: false,
    restriction: null,
    multiple: false,
    accepted: [],
    missingKeys: [],
    photoHint: '',
    listingByAi: false,
    agreed: false,
    restrictionConfirmed: false,
    error: null,
  }
}

/** 読み取りの結果に付いてきた、AI の説明文。なければ空（古いサーバー・作れなかったとき） */
export function generatedDescription(r: Pick<AnalyzeResult, 'generated_description'>): string {
  const text = typeof r.generated_description === 'string' ? r.generated_description.trim() : ''
  return [...text].slice(0, DESCRIPTION_MAX).join('')
}

/** 「商品の説明」に、AI が作った文を入れるか（文があり、出品者がまだ直していないとき） */
export const takesGenerated = (edited: readonly string[], r: Pick<AnalyzeResult, 'generated_description'>) => !edited.includes('listing') && generatedDescription(r) !== ''

/** 出品に載せる説明。「商品の説明」の欄が空なら、これまでどおり出品者が書いた文を使う */
export const listingDescription = (form: Pick<SellForm, 'listing' | 'description'>) => form.listing.trim() || form.description.trim()

/** 読み取りの結果を、手で直していない項目にだけ入れる */
export function mergeAnalysis(form: SellForm, edited: readonly string[], r: AnalyzeResult): SellForm {
  const has = (k: string) => edited.includes(k)
  const attrs = { ...form.attrs }
  for (const a of r.attributes ?? []) if (!has(a.key)) attrs[a.key] = a
  return {
    ...form,
    categoryId: has('category') ? form.categoryId : r.category_id || form.categoryId,
    name: has('name') || !r.name ? form.name : r.name,
    condition: has('condition') ? form.condition : r.condition,
    attrs,
    listing: takesGenerated(edited, r) ? generatedDescription(r) : form.listing,
  }
}

/** 読み取りの結果から判定を取り出す。古い返り値（prohibited だけ）も block として扱う */
export function restrictionFrom(r: AnalyzeResult): Restriction | null {
  if (r.restriction && r.restriction.level !== 'none') return r.restriction
  if (r.prohibited) return { level: 'block', code: '', label: '', message: '', ask: '' }
  return null
}

/** 先へ進めない理由を1つ返す（なければ null）。読み取り中・送信中・出品できない商品は進めない */
export function sellProblem(s: SellState, ctx: SellContext): SellProblem | null {
  if (ctx.uploading) return 'uploading'
  if (s.step === 'reading') return 'reading'
  if (s.restriction?.level === 'block') return 'blocked'
  if (!ctx.hasMainPhoto) return 'needPhoto'
  if (!s.form.name.trim()) return 'needName'
  if (!s.form.categoryId || !ctx.leafCategory) return 'needCategory'
  if (!isValidPrice(parsePrice(s.form.minPrice))) return 'needPrice'
  return null
}

/** 「確かめてから出品」のチェックが要るか */
export const needsRestrictionConfirm = (s: SellState) => s.restriction?.level === 'confirm'

/** 出品の確認で「同意して出品する」を押せるか */
export function canSubmit(s: SellState, ctx: SellContext): boolean {
  return s.step === 'confirm' && sellProblem(s, ctx) === null && s.agreed && (!needsRestrictionConfirm(s) || s.restrictionConfirmed)
}

const mark = (edited: string[], key: string) => (edited.includes(key) ? edited : [...edited, key])
const editable = (s: SellState) => s.step === 'details' || s.step === 'confirm'

export function sellReducer(s: SellState, a: SellAction): SellState {
  switch (a.type) {
    case 'photosChanged': {
      if (s.step === 'submitting') return s
      if (a.count > 0) return s
      // 最後の写真を外したら、読み取った内容も消して最初に戻る（進め方と配送の選択だけ残す）
      const fresh = initialSell({ style: s.form.style })
      return { ...fresh, form: { ...fresh.form, shipMethod: s.form.shipMethod, shipPayer: s.form.shipPayer } }
    }
    case 'readStarted':
      if (s.step === 'submitting' || s.step === 'confirm') return s
      return { ...s, step: 'reading', readError: '', error: null }
    case 'readDone': {
      if (s.step !== 'reading') return s
      const restriction = restrictionFrom(a.result)
      return {
        ...s,
        step: 'details',
        read: 'ok',
        readError: '',
        manual: false,
        form: mergeAnalysis(s.form, s.edited, a.result),
        restriction,
        restrictionConfirmed: false,
        multiple: !!a.result.multiple_items,
        // 写真が変わったので、前の「このまま続ける」は取り消す
        accepted: [],
        missingKeys: a.result.missing_keys ?? [],
        photoHint: a.result.photo_hint ?? '',
        listingByAi: s.listingByAi || takesGenerated(s.edited, a.result),
      }
    }
    case 'readFailed':
      if (s.step !== 'reading') return s
      // 前に読めた内容があれば、それは残す
      return { ...s, step: 'details', read: s.read === 'ok' ? 'ok' : 'failed', readError: a.message }
    case 'chooseManual':
      return s.read === 'failed' ? { ...s, manual: true, readError: '' } : s
    case 'edit': {
      if (!editable(s)) return s
      const value = a.field === 'minPrice' ? formatPriceInput(a.value) : a.value
      const edited = a.field === 'name' || a.field === 'condition' || a.field === 'listing' ? mark(s.edited, a.field) : s.edited
      const error = s.error && s.error.code !== 'api' ? null : s.error
      // 「返品に応じない」という記載で止まっているときは、説明を直したら進めるようにする（出品のときにサーバーがもう一度確かめる）
      const restriction = (a.field === 'description' || a.field === 'listing') && s.restriction?.code === NO_RETURN_CLAUSE ? null : s.restriction
      return { ...s, form: { ...s.form, [a.field]: value }, edited, error, restriction }
    }
    case 'setCategory':
      if (!editable(s)) return s
      return { ...s, form: { ...s.form, categoryId: a.id }, edited: mark(s.edited, 'category'), error: null }
    case 'setShipping':
      if (!editable(s)) return s
      return { ...s, form: { ...s.form, shipMethod: a.method, shipPayer: a.payer } }
    case 'editAttr': {
      if (!editable(s)) return s
      const value = a.value
      const attr: Attribute = value.trim() ? { key: a.key, value, verification_status: 'user_confirmed', source: 'user' } : unknownAttr(a.key)
      return { ...s, form: { ...s.form, attrs: { ...s.form.attrs, [a.key]: attr } }, edited: mark(s.edited, a.key) }
    }
    case 'addNote': {
      // 下の欄に書いた文は説明に足す（画面の側が、足したあとで読み取り直す）
      if (s.step !== 'details') return s
      const text = a.text.trim()
      if (!text) return s
      const description = (s.form.description ? `${s.form.description}\n${text}` : text).slice(0, DESCRIPTION_MAX)
      return { ...s, form: { ...s.form, description } }
    }
    case 'accept':
      return s.accepted.includes(a.what) ? s : { ...s, accepted: [...s.accepted, a.what] }
    case 'proceed': {
      if (s.step !== 'details') return s
      const problem = sellProblem(s, a.ctx)
      if (problem) return { ...s, error: { code: problem } }
      return { ...s, step: 'confirm', error: null }
    }
    case 'back':
      return s.step === 'confirm' ? { ...s, step: 'details', error: null } : s
    case 'setAgreed':
      return s.step === 'confirm' ? { ...s, agreed: a.value, error: null } : s
    case 'setRestrictionConfirmed':
      return s.step === 'confirm' ? { ...s, restrictionConfirmed: a.value, error: null } : s
    case 'submit': {
      if (s.step !== 'confirm') return s
      const problem = sellProblem(s, a.ctx)
      if (problem) return { ...s, error: { code: problem } }
      if (needsRestrictionConfirm(s) && !s.restrictionConfirmed) return { ...s, error: { code: 'needRestrictionConfirm' } }
      if (!s.agreed) return { ...s, error: { code: 'needAgree' } }
      return { ...s, step: 'submitting', error: null }
    }
    case 'submitFailed': {
      if (s.step !== 'submitting') return s
      // サーバーの判定（422）は、読み取りのときと同じ表示にする
      if (a.restriction?.level === 'block') return { ...s, step: 'details', restriction: a.restriction, error: null }
      if (a.restriction?.level === 'confirm') return { ...s, step: 'confirm', restriction: a.restriction, restrictionConfirmed: false, error: { code: 'needRestrictionConfirm' } }
      return { ...s, step: 'confirm', error: { code: 'api', message: a.message } }
    }
  }
}
