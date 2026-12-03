import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import { AgentLoading } from './components/agent/Agent'
import { AppShell } from './components/AppShell'
import { Empty } from './components/ui'
import { HomePage } from './pages/HomePage'
import { IntentDetailPage } from './pages/IntentDetailPage'
import { IntentListedPage } from './pages/IntentListedPage'
import { IntentNewPage } from './pages/IntentNewPage'
import { IntentsPage } from './pages/IntentsPage'
import { ItemDetailPage } from './pages/ItemDetailPage'
import { NegotiationPage } from './pages/NegotiationPage'
import { OrdersPage } from './pages/OrdersPage'
import { RedoPage } from './pages/RedoPage'
import { MessagesPage } from './pages/MessagesPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { ChatPage } from './pages/ChatPage'
import { ProfileEditPage } from './pages/ProfileEditPage'
import { ReviewPage } from './pages/ReviewPage'
import { ItemsPage } from './pages/ItemsPage'
import { LoginPage } from './pages/LoginPage'
import { MyPage } from './pages/MyPage'
import { NotFound } from './pages/Placeholder'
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
        <Route path="intents" element={<IntentsPage />} />
        <Route path="intents/new" element={<IntentNewPage />} />
        <Route path="intents/:id" element={<IntentDetailPage />} />
        <Route path="intents/:id/listed" element={<IntentListedPage />} />
        <Route path="items" element={<ItemsPage />} />
        <Route path="items/new" element={<SellPage />} />
        <Route path="items/:id" element={<ItemDetailPage />} />
        <Route path="items/:id/listed" element={<ListedPage />} />
        <Route path="negotiations/:id" element={<NegotiationPage />} />
        <Route path="negotiations/:id/review" element={<ReviewPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="negotiations/:id/redo" element={<RedoPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="messages/:id" element={<ChatPage />} />
        <Route path="mypage/profile" element={<ProfileEditPage />} />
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
