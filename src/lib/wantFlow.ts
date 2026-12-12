/**
 * 探しものの対話の手順（決まった順に進む。自由な会話ではない）。
 * 文章 → 条件にする → 条件を見せて直す → この条件で探す → 探しています
 * 純粋な処理にして、テストで確かめる（wantFlow.test.ts）。通信は画面の側（WantChatPage）で行う。
 */
import type { Criterion, IntentConditions } from '../api/intents'
import type { Restriction } from '../api/items'
import { formatPriceInput, isValidPrice, parsePrice } from './price'

export type WantStep = 'input' | 'parsing' | 'conditions' | 'submitting' | 'done' | 'blocked'
export type WantError = { code: 'needText' | 'needPrice' } | { code: 'api'; message: string }

export type WantState = {
  step: WantStep
  /** これまでに書いた文章（足した分は改行でつなぐ） */
  text: string
  conditions: IntentConditions | null
  /** 「これ以下なら買う」（入力欄の文字） */
  maxPrice: string
  /** 金額を手で直した（文章から読み取った金額で上書きしない） */
  priceEdited: boolean
  error: WantError | null
  /** 登録できない探しもの */
  blocked: Restriction | null
  /** 登録した探しものの ID（done のとき） */
  intentId: number | null
  /** 最後に送った文（足した分だけ）と、送る前の文。受け付けない文だったら、送る前に戻す */
  lastSent: string
  prevText: string
  /** 探しものとして受け付けない文への返事（said は、その文）。12/12 */
  issue: { code: string; said: string } | null
}

export type WantAction =
  | { type: 'send'; text: string }
  | { type: 'retry' }
  | { type: 'parsed'; conditions: IntentConditions; budgetHint: number | null; restriction?: Restriction | null; issue?: { code: string } | null }
  | { type: 'parseFailed'; message: string }
  | { type: 'removeCriterion'; list: 'required' | 'preferred'; index: number }
  | { type: 'setPrice'; value: string }
  | { type: 'submit' }
  | { type: 'submitted'; id: number }
  | { type: 'submitFailed'; message: string; restriction?: Restriction | null }
  | { type: 'restart' }

export const TEXT_MAX = 1000

export function initialWant(existing?: { text: string; conditions: IntentConditions; maxPrice: number }): WantState {
  return {
    step: existing ? 'conditions' : 'input',
    text: existing?.text ?? '',
    conditions: existing?.conditions ?? null,
    maxPrice: existing ? formatPriceInput(String(existing.maxPrice)) : '',
    priceEdited: !!existing,
    error: null,
    blocked: null,
    intentId: null,
    lastSent: '',
    prevText: existing?.text ?? '',
    issue: null,
  }
}

/** 文章を送れる段か（条件にしている間・登録している間・終わったあとは送れない） */
export const canSend = (s: WantState) => s.step === 'input' || s.step === 'conditions'

export function wantReducer(s: WantState, a: WantAction): WantState {
  switch (a.type) {
    case 'send': {
      if (!canSend(s)) return s
      const added = a.text.trim()
      if (!added) return s.text ? s : { ...s, error: { code: 'needText' } }
      const text = (s.text ? `${s.text}\n${added}` : added).slice(0, TEXT_MAX)
      return { ...s, step: 'parsing', text, error: null, prevText: s.text, lastSent: added, issue: null }
    }
    case 'retry':
      return canSend(s) && s.text ? { ...s, step: 'parsing', error: null } : s
    case 'parsed': {
      if (s.step !== 'parsing') return s
      // 受け付けない文: 探しものにせず、送る前の文に戻して、理由を返す（AI への指示は、取引できないものより先に伝える）
      const issue = a.issue?.code ? { code: a.issue.code, said: s.lastSent || s.text } : null
      const back = { ...s, step: s.conditions ? ('conditions' as const) : ('input' as const), text: s.prevText, issue, error: null }
      if (issue?.code === 'injection') return back
      if (a.restriction?.level === 'block') return { ...s, step: 'blocked', blocked: a.restriction, error: null }
      if (issue) return back
      const maxPrice = !s.priceEdited && a.budgetHint ? formatPriceInput(String(a.budgetHint)) : s.maxPrice
      return { ...s, step: 'conditions', conditions: a.conditions, maxPrice, error: null }
    }
    case 'parseFailed':
      if (s.step !== 'parsing') return s
      // 前の条件があれば、それを残して戻る
      return { ...s, step: s.conditions ? 'conditions' : 'input', error: { code: 'api', message: a.message } }
    case 'removeCriterion': {
      if (s.step !== 'conditions' || !s.conditions) return s
      const list: Criterion[] = s.conditions[a.list].filter((_, i) => i !== a.index)
      return { ...s, conditions: { ...s.conditions, [a.list]: list } }
    }
    case 'setPrice':
      if (s.step !== 'conditions') return s
      return { ...s, maxPrice: formatPriceInput(a.value), priceEdited: true, error: s.error?.code === 'needPrice' ? null : s.error }
    case 'submit':
      if (s.step !== 'conditions' || !s.conditions) return s
      if (!isValidPrice(parsePrice(s.maxPrice))) return { ...s, error: { code: 'needPrice' } }
      return { ...s, step: 'submitting', error: null }
    case 'submitted':
      return s.step === 'submitting' ? { ...s, step: 'done', intentId: a.id, error: null } : s
    case 'submitFailed':
      if (s.step !== 'submitting') return s
      if (a.restriction?.level === 'block') return { ...s, step: 'blocked', blocked: a.restriction, error: null }
      return { ...s, step: 'conditions', error: { code: 'api', message: a.message } }
    case 'restart':
      return initialWant()
  }
}
