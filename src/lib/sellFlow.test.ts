import { describe, expect, it } from 'vitest'
import type { AnalyzeResult, Restriction } from '../api/items'
import {
  canSubmit,
  conditionForDamage,
  currentQuestion,
  FALLBACK_CHOICES,
  fallbackQuestions,
  generatedDescription,
  initialSell,
  listingDescription,
  mergeAnalysis,
  mergeQuestions,
  missingRequired,
  sellProblem,
  sellReducer,
  type SellAction,
  type SellContext,
  type SellState,
} from './sellFlow'

const result = (extra: Partial<AnalyzeResult> = {}): AnalyzeResult => ({
  category_id: 12,
  name: 'Anker 733 Power Bank',
  condition: 'good',
  attributes: [
    { key: 'model', value: 'A1651', verification_status: 'observed', source: 'photo' },
    { key: 'damage', value: '目立った傷や汚れなし', verification_status: 'inferred', source: 'photo' },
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
    // 手で入力するときも、傷や汚れ（必須）と付属品を、選択肢つきで聞く
    expect(s.questions.map((q) => q.key)).toEqual(['damage', 'accessories'])
    expect(currentQuestion(s)?.choices.length).toBe(3)
    s = run(s, { type: 'edit', field: 'name', value: '文庫本セット' }, { type: 'setCategory', id: 7 }, { type: 'edit', field: 'minPrice', value: '2800' }, { type: 'proceed', ctx })
    expect(s).toMatchObject({ step: 'details', error: { code: 'needDamage' } })
    s = run(s, { type: 'answer', key: 'damage', value: '角に小さな折れ' }, { type: 'proceed', ctx })
    expect(s.step).toBe('confirm')
  })

  it('傷や汚れは必須。写真から読めていなければ最初に聞き、答えるまで確認へ進めない', () => {
    const unknownDamage = { key: 'damage', value: null, verification_status: 'unknown' as const, source: null }
    const questions = [
      { key: 'damage', required: true, choices: [{ value: '目立った傷や汚れなし', condition: 'good' as const }, { value: '少し傷や汚れあり', condition: 'fair' as const }] },
      { key: 'accessories', required: false, choices: [{ value: '箱あり' }] },
      { key: 'model', required: false, choices: [] },
    ]
    let s = read({ attributes: [unknownDamage], questions })
    s = sellReducer(s, { type: 'edit', field: 'minPrice', value: '5000' })
    expect(currentQuestion(s)?.key).toBe('damage')
    expect(sellProblem(s, ctx)).toBe('needDamage')
    // 必須の項目は飛ばせない
    expect(sellReducer(s, { type: 'skipQuestion', key: 'damage' })).toBe(s)
    // 選択肢を押すと、値（出品者が答えた）と商品の状態がそろう。次の問いへ
    s = sellReducer(s, { type: 'answer', key: 'damage', value: '少し傷や汚れあり', condition: 'fair' })
    expect(s.form.attrs.damage).toEqual({ key: 'damage', value: '少し傷や汚れあり', verification_status: 'user_confirmed', source: 'user' })
    expect(s.form.condition).toBe('fair')
    expect(sellProblem(s, ctx)).toBeNull()
    expect(currentQuestion(s)?.key).toBe('accessories')
    // 必須でない問いは「わからない」で飛ばせる。下の欄に書いた答えも、そのまま値になる
    s = run(s, { type: 'skipQuestion', key: 'accessories' }, { type: 'answer', key: 'model', value: ' A1651 ' })
    expect(s.answers).toEqual({ damage: '少し傷や汚れあり', accessories: '', model: 'A1651' })
    expect(s.form.attrs.model.value).toBe('A1651')
    expect(currentQuestion(s)).toBeNull()
    // 読み取り直しても、答えた値・状態は上書きせず、同じ問いを2回聞かない
    s = run(s, { type: 'readStarted' }, { type: 'readDone', result: result({ attributes: [unknownDamage], condition: 'good', questions }) })
    expect(s.form.attrs.damage.value).toBe('少し傷や汚れあり')
    expect(s.form.condition).toBe('fair')
    expect(s.questions.map((q) => q.key)).toEqual(['damage', 'accessories', 'model'])
    expect(currentQuestion(s)).toBeNull()
    // 表で傷や汚れを消したら、もう一度聞く
    s = sellReducer(s, { type: 'editAttr', key: 'damage', value: '' })
    expect(currentQuestion(s)?.key).toBe('damage')
    expect(sellReducer(s, { type: 'proceed', ctx })).toMatchObject({ step: 'details', error: { code: 'needDamage' } })
  })

  it('写真から読めていた傷や汚れを表で消したら、選択肢つきで最初に聞く', () => {
    let s = read({ questions: [{ key: 'accessories', required: false, choices: [] }] })
    expect(currentQuestion(s)?.key).toBe('accessories')
    s = sellReducer(s, { type: 'editAttr', key: 'damage', value: ' ' })
    expect(currentQuestion(s)).toEqual({ key: 'damage', required: true, choices: FALLBACK_CHOICES.damage })
    s = sellReducer(s, { type: 'answer', key: 'damage', value: '傷や汚れあり', condition: 'poor' })
    expect(s.form.condition).toBe('poor')
    expect(s.questions.map((q) => q.key)).toEqual(['damage', 'accessories'])
    expect(currentQuestion(s)?.key).toBe('accessories')
  })

  it('questions を返さない古いサーバーでも、傷や汚れが分からなければ聞く', () => {
    const s = read({ attributes: [{ key: 'damage', value: null, verification_status: 'unknown', source: null }] })
    expect(s.questions.map((q) => q.key)).toEqual(['damage', 'accessories'])
    expect(s.questions[0]).toMatchObject({ required: true, choices: FALLBACK_CHOICES.damage })
    expect(fallbackQuestions(read().form.attrs).map((q) => q.key)).toEqual(['accessories'])
  })

  it('サーバーが必須にしていなくても、傷や汚れは必須として聞く', () => {
    expect(mergeQuestions([], [{ key: 'damage', required: false, choices: [] }])[0].required).toBe(true)
  })

  it('「目立った傷や汚れなし」を選んでも、新品・未使用に近いはそのまま', () => {
    expect(conditionForDamage('new', 'good')).toBe('new')
    expect(conditionForDamage('like_new', 'good')).toBe('like_new')
    expect(conditionForDamage('new', 'fair')).toBe('fair')
    expect(conditionForDamage('fair', 'good')).toBe('good')
    expect(missingRequired({ damage: { key: 'damage', value: '  ', verification_status: 'user_confirmed', source: 'user' } })).toEqual(['damage'])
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

  it('AI が作った説明文は「商品の説明」に入り、直せる。出品にはその文を載せる', () => {
    let s = read({ generated_description: ' Anker のモバイルバッテリーです。目立つ傷はありません。 ' })
    expect(s.form.listing).toBe('Anker のモバイルバッテリーです。目立つ傷はありません。')
    expect(s.listingByAi).toBe(true)
    expect(listingDescription(s.form)).toBe('Anker のモバイルバッテリーです。目立つ傷はありません。')
    s = run(s, { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx }, { type: 'edit', field: 'listing', value: '1年使いました。箱はありません。' })
    expect(listingDescription(s.form)).toBe('1年使いました。箱はありません。')
  })

  it('説明文が返ってこなければ欄は空で、これまでどおり書いた文を載せる', () => {
    for (const extra of [{}, { generated_description: '' }, { generated_description: '   ' }]) {
      const s = run(read(extra), { type: 'addNote', text: 'ケーブルはなしです' })
      expect(s.form.listing).toBe('')
      expect(s.listingByAi).toBe(false)
      expect(listingDescription(s.form)).toBe('ケーブルはなしです')
    }
  })

  it('直した説明は、読み取り直しても上書きしない。直していなければ新しい文に替える', () => {
    const again = (s: SellState, text: string) => run(s, { type: 'readStarted' }, { type: 'readDone', result: result({ generated_description: text }) })
    const s = read({ generated_description: '最初の文' })
    expect(again(s, '新しい文').form.listing).toBe('新しい文')
    // 次の読み取りで文が返らなくても、前の文は残す
    expect(again(s, '').form.listing).toBe('最初の文')
    const edited = sellReducer(s, { type: 'edit', field: 'listing', value: '自分で書いた文' })
    expect(again(edited, '新しい文').form.listing).toBe('自分で書いた文')
    // 空に直したら、空のまま（書いた文を載せる）
    const cleared = run(sellReducer(s, { type: 'edit', field: 'listing', value: '' }), { type: 'addNote', text: '箱あり' })
    expect(again(cleared, '新しい文').form.listing).toBe('')
    expect(listingDescription(cleared.form)).toBe('箱あり')
  })

  it('長すぎる説明文は 2000 文字で切る。文字でない値は空として扱う', () => {
    expect(generatedDescription({ generated_description: 'あ'.repeat(2500) })).toHaveLength(2000)
    expect(generatedDescription({ generated_description: 3 as unknown as string })).toBe('')
    expect(generatedDescription({})).toBe('')
  })

  it('最後の写真を外したら、「商品の説明」も消える', () => {
    const s = sellReducer(read({ generated_description: '最初の文' }), { type: 'photosChanged', count: 0 })
    expect(s.form.listing).toBe('')
    expect(s.listingByAi).toBe(false)
  })

  it('「返品不可」などの記載で止まったら、「商品の説明」を直しても進められる', () => {
    const noReturn: Restriction = { level: 'block', code: 'no_return_clause', label: '返品に応じないという記載', message: 'その部分を消してください。', ask: '' }
    let s = run(read({ generated_description: '返品不可です' }), { type: 'edit', field: 'minPrice', value: '5000' }, { type: 'proceed', ctx }, { type: 'setAgreed', value: true }, { type: 'submit', ctx }, { type: 'submitFailed', message: '', restriction: noReturn })
    expect(sellProblem(s, ctx)).toBe('blocked')
    s = sellReducer(s, { type: 'edit', field: 'listing', value: '箱あり' })
    expect(s.restriction).toBeNull()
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
