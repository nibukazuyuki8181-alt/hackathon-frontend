import { describe, expect, it } from 'vitest'
import type { AnalyzeResult, Restriction } from '../api/items'
import { canSubmit, initialSell, mergeAnalysis, sellProblem, sellReducer, type SellAction, type SellContext, type SellState } from './sellFlow'

const result = (extra: Partial<AnalyzeResult> = {}): AnalyzeResult => ({
  category_id: 12,
  name: 'Anker 733 Power Bank',
  condition: 'good',
  attributes: [
    { key: 'model', value: 'A1651', verification_status: 'observed', source: 'photo' },
    { key: 'accessories', value: null, verification_status: 'unknown', source: null },
  ],
  multiple_items: false,
  prohibited: false,
  missing_keys: ['accessories'],
  photo_hint: '',
  ...extra,
})
const ctx: SellContext = { hasMainPhoto: true, uploading: false, leafCategory: true }
const run = (s: SellState, ...actions: SellAction[]) => actions.reduce(sellReducer, s)
const read = (extra: Partial<AnalyzeResult> = {}) => run(initialSell(), { type: 'photosChanged', count: 1 }, { type: 'readStarted' }, { type: 'readDone', result: result(extra) })
const confirmNotice: Restriction = { level: 'confirm', code: 'battery', label: 'モバイルバッテリー', message: '', ask: 'PSE マークがあるものだけ出品できます。' }
const blockNotice: Restriction = { level: 'block', code: 'medicine', label: '医薬品', message: '医薬品は、法律で許可のない人が売ることができません。', ask: '' }

describe('出品の対話の手順', () => {
  it('写真 → 読み取り中 → 項目 → 確認 → 出品、の順に進む', () => {
    let s = initialSell()
    expect(s.step).toBe('photos')
    s = wantStep(s, { type: 'readStarted' }, 'reading')
    s = wantStep(s, { type: 'readDone', result: result() }, 'details')
    expect(s.form).toMatchObject({ name: 'Anker 733 Power Bank', categoryId: 12, condition: 'good' })
    expect(s.form.attrs.model.value).toBe('A1651')
    s = sellReducer(s, { type: 'edit', field: 'minPrice', value: '5000' })
    expect(s.form.minPrice).toBe('5,000')
    s = wantStep(s, { type: 'proceed', ctx }, 'confirm')
    expect(canSubmit(s, ctx)).toBe(false) // 同意がまだ
    s = sellReducer(s, { type: 'setAgreed', value: true })
    expect(canSubmit(s, ctx)).toBe(true)
    wantStep(s, { type: 'submit', ctx }, 'submitting')
  })

  it('「これ以上なら売る」金額は必須（空・300円未満では確認へ進めない）', () => {
    const s = read()
    expect(sellReducer(s, { type: 'proceed', ctx })).toMatchObject({ step: 'details', error: { code: 'needPrice' } })
    const low = run(s, { type: 'edit', field: 'minPrice', value: '299' }, { type: 'proceed', ctx })
    expect(low).toMatchObject({ step: 'details', error: { code: 'needPrice' } })
  })

  it('読み取り中・写真の送信中は、確認へ進めず、出品もできない', () => {
    const priced = sellReducer(read(), { type: 'edit', field: 'minPrice', value: '5000' })
    expect(sellProblem(priced, { ...ctx, uploading: true })).toBe('uploading')
    expect(sellReducer(priced, { type: 'proceed', ctx: { ...ctx, uploading: true } })).toMatchObject({ step: 'details', error: { code: 'uploading' } })
    const reading = sellReducer(priced, { type: 'readStarted' })
    expect(sellProblem(reading, ctx)).toBe('reading')
    expect(sellReducer(reading, { type: 'proceed', ctx })).toBe(reading)
    const confirm = run(priced, { type: 'proceed', ctx }, { type: 'setAgreed', value: true })
    expect(canSubmit(confirm, { ...ctx, uploading: true })).toBe(false)
  })

  it('最後の写真を外したら、読み取った内容も消える（進め方と配送の選択は残る）', () => {
    const s = run(read(), { type: 'edit', field: 'style', value: 'firm' }, { type: 'setShipping', method: 'nekopos', payer: 'buyer' }, { type: 'edit', field: 'minPrice', value: '5000' })
    const cleared = sellReducer(s, { type: 'photosChanged', count: 0 })
    expect(cleared).toMatchObject({ step: 'photos', read: 'none', edited: [] })
    expect(cleared.form).toMatchObject({ name: '', minPrice: '', attrs: {}, style: 'firm', shipMethod: 'nekopos', shipPayer: 'buyer' })
    // 写真が残っているなら、内容はそのまま
    expect(sellReducer(s, { type: 'photosChanged', count: 2 })).toBe(s)
  })

  it('写真を外したあとに遅れて届いた読み取りの結果は捨てる', () => {
    const cleared = sellReducer(sellReducer(read(), { type: 'readStarted' }), { type: 'photosChanged', count: 0 })
    expect(sellReducer(cleared, { type: 'readDone', result: result() })).toBe(cleared)
  })

  it('手で直した項目は、読み取り直しても上書きしない', () => {
    const s = run(read(), { type: 'edit', field: 'name', value: 'Anker のバッテリー' }, { type: 'editAttr', key: 'model', value: 'A1651-JP' }, { type: 'readStarted' }, { type: 'readDone', result: result({ name: '別の名前', condition: 'fair' }) })
    expect(s.form.name).toBe('Anker のバッテリー')
    expect(s.form.attrs.model).toMatchObject({ value: 'A1651-JP', source: 'user', verification_status: 'user_confirmed' })
    expect(s.form.condition).toBe('fair') // 直していない項目は新しい結果になる
  })

  it('項目を空に直すと、未確認に戻る', () => {
    const s = sellReducer(read(), { type: 'editAttr', key: 'model', value: '  ' })
    expect(s.form.attrs.model).toMatchObject({ value: null, verification_status: 'unknown' })
  })

  it('特集などで先に選んだカテゴリは、読み取りで上書きしない', () => {
    const form = mergeAnalysis(initialSell({ categoryId: 99 }).form, ['category'], result())
    expect(form.categoryId).toBe(99)
  })

  it('読み取りに失敗したら、やり直すか、手で入力して続けられる', () => {
    let s = run(initialSell(), { type: 'readStarted' }, { type: 'readFailed', message: '混み合っています' })
    expect(s).toMatchObject({ step: 'details', read: 'failed', manual: false })
    s = sellReducer(s, { type: 'chooseManual' })
    expect(s.manual).toBe(true)
    s = run(s, { type: 'edit', field: 'name', value: '文庫本セット' }, { type: 'setCategory', id: 7 }, { type: 'edit', field: 'minPrice', value: '2800' }, { type: 'proceed', ctx })
    expect(s.step).toBe('confirm')
  })

  it('前に読めていれば、読み取り直しの失敗で内容を消さない', () => {
    const s = run(read(), { type: 'readStarted' }, { type: 'readFailed', message: 'x' })
    expect(s).toMatchObject({ step: 'details', read: 'ok', readError: 'x' })
    expect(s.form.name).toBe('Anker 733 Power Bank')
  })

  it('商品名・カテゴリ・本体の写真がなければ進めない', () => {
    const s = sellReducer(read(), { type: 'edit', field: 'minPrice', value: '5000' })
    expect(sellProblem(s, { ...ctx, hasMainPhoto: false })).toBe('needPhoto')
    expect(sellProblem(s, { ...ctx, leafCategory: false })).toBe('needCategory')
    expect(sellProblem(sellReducer(s, { type: 'edit', field: 'name', value: ' ' }), ctx)).toBe('needName')
  })

  it('出品できない商品（block）は先へ進めない', () => {
    const s = sellReducer(read({ restriction: blockNotice, prohibited: true }), { type: 'edit', field: 'minPrice', value: '5000' })
    expect(s.restriction).toEqual(blockNotice)
    expect(sellReducer(s, { type: 'proceed', ctx })).toMatchObject({ step: 'details', error: { code: 'blocked' } })
  })

  it('古い返り値（prohibited だけ）も出品できない扱いにする', () => {
    expect(read({ prohibited: true }).restriction?.level).toBe('block')
  })

  it('確かめてから出品（confirm）は、確認の画面でチェックが要る', () => {
    let s = run(read({ restriction: confirmNotice }), { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx }, { type: 'setAgreed', value: true })
    expect(canSubmit(s, ctx)).toBe(false)
    expect(sellReducer(s, { type: 'submit', ctx })).toMatchObject({ step: 'confirm', error: { code: 'needRestrictionConfirm' } })
    s = sellReducer(s, { type: 'setRestrictionConfirmed', value: true })
    expect(canSubmit(s, ctx)).toBe(true)
    expect(sellReducer(s, { type: 'submit', ctx }).step).toBe('submitting')
  })

  it('同意のチェックがなければ出品できない', () => {
    const s = run(read(), { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx })
    expect(sellReducer(s, { type: 'submit', ctx })).toMatchObject({ step: 'confirm', error: { code: 'needAgree' } })
  })

  it('出品のときにサーバーが止めたら（422）、読み取りのときと同じ表示にする', () => {
    const submitting = run(read(), { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx }, { type: 'setAgreed', value: true }, { type: 'submit', ctx })
    expect(sellReducer(submitting, { type: 'submitFailed', message: '', restriction: blockNotice })).toMatchObject({ step: 'details', restriction: blockNotice })
    expect(sellReducer(submitting, { type: 'submitFailed', message: '', restriction: confirmNotice })).toMatchObject({ step: 'confirm', restriction: confirmNotice, restrictionConfirmed: false })
    expect(sellReducer(submitting, { type: 'submitFailed', message: '通信に失敗しました' })).toMatchObject({ step: 'confirm', error: { code: 'api', message: '通信に失敗しました' } })
  })

  it('「返品不可」などの記載で止まったら、説明を直すと進められる', () => {
    const noReturn: Restriction = { level: 'block', code: 'no_return_clause', label: '返品に応じないという記載', message: 'その部分を消してください。', ask: '' }
    let s = run(read(), { type: 'edit', field: 'description', value: '返品不可です' }, { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx }, { type: 'setAgreed', value: true }, { type: 'submit', ctx }, { type: 'submitFailed', message: '', restriction: noReturn })
    expect(sellProblem(s, ctx)).toBe('blocked')
    s = sellReducer(s, { type: 'edit', field: 'description', value: '箱あり' })
    expect(s.restriction).toBeNull()
    expect(sellProblem(s, ctx)).toBeNull()
  })

  it('複数写っている・個人情報の注意は、写真が変わるともう一度出す', () => {
    let s = read({ multiple_items: true })
    expect(s.multiple).toBe(true)
    s = sellReducer(s, { type: 'accept', what: 'multiple' })
    expect(s.accepted).toEqual(['multiple'])
    s = run(s, { type: 'readStarted' }, { type: 'readDone', result: result({ multiple_items: true }) })
    expect(s.accepted).toEqual([])
  })

  it('下の欄に書いた文は、説明に足す', () => {
    const s = run(read(), { type: 'addNote', text: 'ケーブルはなしです' }, { type: 'addNote', text: '1年使いました' })
    expect(s.form.description).toBe('ケーブルはなしです\n1年使いました')
  })

  it('確認から戻れる。出品している間は戻れない', () => {
    const confirm = run(read(), { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx })
    expect(sellReducer(confirm, { type: 'back' }).step).toBe('details')
    const submitting = run(confirm, { type: 'setAgreed', value: true }, { type: 'submit', ctx })
    expect(sellReducer(submitting, { type: 'back' })).toBe(submitting)
  })
})

function wantStep(s: SellState, a: SellAction, step: SellState['step']): SellState {
  const next = sellReducer(s, a)
  expect(next.step).toBe(step)
  return next
}
