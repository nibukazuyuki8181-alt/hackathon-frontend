import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import { updateMe, uploadAvatar } from '../api/me'
import { useAuth, useMe } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { AppHeader, BottomAction, SectionBand } from '../components/ui'
import ui from '../components/ui.module.css'
import { prepareImage } from '../lib/image'
import { texts } from '../texts'

const t = texts.profile

/** プロフィールの編集（ニックネーム・ひとこと・アイコン） */
export function ProfileEditPage() {
  const me = useMe()
  const { refresh } = useAuth()
  const [name, setName] = useState(me.display_name)
  const [bio, setBio] = useState(me.bio)
  const [avatar, setAvatar] = useState(me.avatar_url)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const pickAvatar = async (file: File) => {
    setBusy(true)
    setMessage('')
    try {
      const updated = await uploadAvatar(await prepareImage(file))
      setAvatar(updated.avatar_url)
      refresh(updated)
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      refresh(await updateMe({ display_name: name, bio }))
      setMessage(t.saved)
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : texts.errors.unknown)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={ui.page} onSubmit={save} noValidate>
      <AppHeader title={t.edit} back backTo="/mypage/settings/account" />
      <SectionBand>{t.avatar}</SectionBand>
      <div className={ui.section} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Avatar url={avatar} size={72} name={name} />
        <label className={ui.buttonOutline} style={{ width: 'auto', position: 'relative', cursor: 'pointer' }}>
          {t.changeAvatar}
          <input
            type="file"
            accept="image/*"
            aria-label={t.changeAvatar}
            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void pickAvatar(f)
            }}
          />
        </label>
      </div>
      <SectionBand>{t.title}</SectionBand>
      <div className={ui.section}>
        <label className={ui.field}>
          {texts.login.displayName}
          <input className={ui.input} value={name} maxLength={50} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={ui.field}>
          {t.bio}
          <textarea className={ui.textarea} value={bio} maxLength={160} placeholder={t.bioPlaceholder} onChange={(e) => setBio(e.target.value)} />
          <span className={ui.fieldHint}>{t.bioHint}</span>
        </label>
      </div>
      <BottomAction>
        {message && (
          <p className={ui.note} role="status">
            {message}
          </p>
        )}
        <button className={ui.button} disabled={busy || !name.trim()}>
          {t.save}
        </button>
      </BottomAction>
    </form>
  )
}
