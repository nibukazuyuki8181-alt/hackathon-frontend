import { Link } from 'react-router'
import { CameraIcon, SearchPlusIcon } from '../components/icons'
import { AppHeader, Empty } from '../components/ui'
import { texts } from '../texts/ja'
import styles from './HomePage.module.css'

const t = texts.home

/** ホーム。大きなボタン2つと、自分の取引（M3以降で中身を入れる） */
export function HomePage() {
  return (
    <>
      <AppHeader title={t.title} />
      <div className={styles.actions}>
        <Link to="/intents/new" className={styles.bigButton}>
          <SearchPlusIcon size={28} />
          {t.addIntent}
        </Link>
        <Link to="/items/new" className={styles.bigButton}>
          <CameraIcon size={28} />
          {t.addItem}
        </Link>
      </div>
      <Empty>{t.empty}</Empty>
    </>
  )
}
