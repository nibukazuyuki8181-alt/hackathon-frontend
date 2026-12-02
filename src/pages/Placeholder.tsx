import { Link } from 'react-router'
import { AppHeader, Empty } from '../components/ui'
import { texts } from '../texts/ja'

/** まだ作っていない画面。中身は各機能の実装で置き換える */
export function Placeholder({ title, message = texts.common.comingSoon }: { title: string; message?: string }) {
  return (
    <>
      <AppHeader title={title} />
      <Empty>{message}</Empty>
    </>
  )
}

export function NotFound() {
  return (
    <>
      <AppHeader title={texts.common.notFound} />
      <Empty>
        <Link to="/">{texts.common.backHome}</Link>
      </Empty>
    </>
  )
}
