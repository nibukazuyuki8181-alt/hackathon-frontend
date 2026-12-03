import { useState } from 'react'
import { Link } from 'react-router'
import type { Registration } from '../api/me'
import { texts } from '../texts'
import ui from './ui.module.css'

const t = texts.register

/** 会員登録の入力欄（ニックネーム・氏名・フリガナ・生年月日・規約への同意・メールのお知らせ） */
export function RegistrationFields({ value, onChange }: { value: Registration; onChange: (r: Registration) => void }) {
  const set = (k: keyof Registration) => (e: { target: HTMLInputElement }) =>
    onChange({ ...value, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  return (
    <>
      <label className={ui.field}>
        {texts.login.displayName}
        <input className={ui.input} value={value.display_name} onChange={set('display_name')} maxLength={50} autoComplete="nickname" />
        <span className={ui.fieldHint}>{texts.login.displayNameHint}</span>
      </label>
      <fieldset className={ui.fieldGroup} style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className={ui.field} style={{ padding: 0 }}>
          {t.name}
        </legend>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16 }}>
          <label className={ui.field}>
            {t.family}
            <input className={ui.input} value={value.family_name} onChange={set('family_name')} maxLength={30} autoComplete="family-name" />
          </label>
          <label className={ui.field}>
            {t.given}
            <input className={ui.input} value={value.given_name} onChange={set('given_name')} maxLength={30} autoComplete="given-name" />
          </label>
          <label className={ui.field}>
            {t.familyKana}
            <input className={ui.input} value={value.family_kana} onChange={set('family_kana')} maxLength={30} placeholder={texts.common.kanaFamilyPlaceholder} />
          </label>
          <label className={ui.field}>
            {t.givenKana}
            <input className={ui.input} value={value.given_kana} onChange={set('given_kana')} maxLength={30} placeholder={texts.common.kanaGivenPlaceholder} />
          </label>
        </div>
        <span className={ui.fieldHint}>{t.nameHint}</span>
      </fieldset>
      <label className={ui.field}>
        {t.birth}
        <input className={ui.input} type="date" value={value.birth_date} max={today} min="1900-01-01" onChange={set('birth_date')} autoComplete="bday" />
        <span className={ui.fieldHint}>{t.birthHint}</span>
      </label>
      <label className={ui.checkRow}>
        <input type="checkbox" checked={value.agree_terms} onChange={set('agree_terms')} />
        <span>
          {t.agreePre}
          <Link to="/legal/terms" target="_blank">
            {texts.legal.terms}
          </Link>
          {t.and}
          <Link to="/legal/privacy" target="_blank">
            {texts.legal.privacy}
          </Link>
          {t.agree}
        </span>
      </label>
      <label className={ui.checkRow}>
        <input type="checkbox" checked={value.email_notify} onChange={set('email_notify')} />
        <span>
          {t.emailNotify}
          <small>{t.emailNotifyHint}</small>
        </span>
      </label>
    </>
  )
}
