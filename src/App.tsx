import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import { AgentLoading } from './components/agent/Agent'
import { AppShell } from './components/AppShell'
import { Empty } from './components/ui'
import { HomePage } from './pages/HomePage'
import { IntentDetailPage } from './pages/IntentDetailPage'
import { IntentListedPage } from './pages/IntentListedPage'
import { IntentEditPage, IntentNewPage } from './pages/IntentNewPage'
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
import { AccountSettingsPage, DisplaySettingsPage, FeatureSettingsPage, NotificationSettingsPage } from './pages/SettingsPages'
import { HelpPage, LegalPage, PrivacyPage, PublicFrame, SellGuidePage, TermsPage } from './pages/InfoPages'
import { TodosPage } from './pages/TodosPage'
import { ProfilePage } from './pages/ProfilePage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import { TradePage } from './pages/TradePage'
import { AddressPage, PaymentPage } from './pages/AddressPaymentPages'
import { FeaturePage } from './pages/FeaturePage'
import { texts } from './texts/ja'

function Screens() {
  const a = useAuth()

  if (a.status === 'loading') return <AgentLoading label={texts.common.loading} />
  if (a.status === 'error') return <Empty>{a.message}</Empty>
  // メールアドレスの確認が済むまでは、確認の案内だけ（規約などは読める）
  if (a.status === 'needsVerification') {
    return (
      <Routes>
        <Route path="/legal/terms" element={<PublicFrame><TermsPage /></PublicFrame>} />
        <Route path="/legal/privacy" element={<PublicFrame><PrivacyPage /></PublicFrame>} />
        <Route path="*" element={<VerifyEmailPage />} />
      </Routes>
    )
  }
  if (a.status !== 'ready') {
    return (
      <Routes>
        <Route index element={<TopPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/help" element={<PublicFrame><HelpPage /></PublicFrame>} />
        <Route path="/legal" element={<PublicFrame><LegalPage base="/legal" /></PublicFrame>} />
        <Route path="/legal/terms" element={<PublicFrame><TermsPage /></PublicFrame>} />
        <Route path="/legal/privacy" element={<PublicFrame><PrivacyPage /></PublicFrame>} />
        <Route path="/guide/sell" element={<PublicFrame><SellGuidePage /></PublicFrame>} />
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
        <Route path="intents/:id/edit" element={<IntentEditPage />} />
        <Route path="intents/:id/listed" element={<IntentListedPage />} />
        <Route path="items" element={<ItemsPage />} />
        <Route path="items/new" element={<SellPage />} />
        <Route path="items/:id" element={<ItemDetailPage />} />
        <Route path="items/:id/listed" element={<ListedPage />} />
        <Route path="negotiations/:id" element={<NegotiationPage />} />
        <Route path="negotiations/:id/review" element={<ReviewPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<TradePage />} />
        <Route path="mypage/address" element={<AddressPage />} />
        <Route path="mypage/payment" element={<PaymentPage />} />
        <Route path="negotiations/:id/redo" element={<RedoPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="messages/:id" element={<ChatPage />} />
        <Route path="mypage/profile" element={<ProfileEditPage />} />
        <Route path="mypage" element={<MyPage />} />
        <Route path="mypage/settings/account" element={<AccountSettingsPage />} />
        <Route path="mypage/settings/notifications" element={<NotificationSettingsPage />} />
        <Route path="mypage/settings/features" element={<FeatureSettingsPage />} />
        <Route path="mypage/settings/display" element={<DisplaySettingsPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="legal" element={<LegalPage base="/legal" />} />
        <Route path="legal/terms" element={<TermsPage />} />
        <Route path="legal/privacy" element={<PrivacyPage />} />
        <Route path="guide/sell" element={<SellGuidePage />} />
        <Route path="todos" element={<TodosPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="features/:id" element={<FeaturePage />} />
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
