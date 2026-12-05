import { Link } from 'react-router'
import { AppHeader } from '../components/ui'
import ui from '../components/ui.module.css'
import { texts } from '../texts'

export function NotFound() {
  return (
    <div className={ui.page}>
      <AppHeader title={texts.common.notFound} />
      <div className={ui.state}>
        <Link to="/" className={ui.buttonSmall}>
          {texts.common.backToChat}
        </Link>
      </div>
    </div>
  )
}
