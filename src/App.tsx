import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import { AgentLoading } from './components/agent/Agent'
import { AppShell } from './components/AppShell'
import { Empty } from './components/ui'
import { HomePage } from './pages/HomePage'
import { ItemDetailPage } from './pages/ItemDetailPage'
import { ItemsPage } from './pages/ItemsPage'
import { LoginPage } from './pages/LoginPage'
import { MyPage } from './pages/MyPage'
import { NotFound, Placeholder } from './pages/Placeholder'
import { SellPage } from './pages/SellPage'
import { TopPage } from './pages/TopPage'
import { ListedPage } from './pages/ListedPage'
import { texts } from './texts/ja'

function Screens() {
  const a = useAuth()

  if (a.status === 'loading') return <AgentLoading label={texts.common.loading} />
  if (a.status === 'error') return <Empty>{a.message}</Empty>
  if (a.status !== 'ready') {
    return (
      <Routes>
        <Route index element={<TopPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="intents" element={<Placeholder title={texts.intents.title} message={texts.intents.empty} />} />
        <Route path="intents/new" element={<Placeholder title={texts.home.addIntent} />} />
        <Route path="items" element={<ItemsPage />} />
        <Route path="items/new" element={<SellPage />} />
        <Route path="items/:id" element={<ItemDetailPage />} />
        <Route path="items/:id/listed" element={<ListedPage />} />
        <Route path="mypage" element={<MyPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Screens />
      </AuthProvider>
    </BrowserRouter>
  )
}
