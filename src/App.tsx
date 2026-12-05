import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import { AgentLoading } from './components/agent/Agent'
import { AppShell } from './components/AppShell'
import { ScrollArea } from './components/ScrollArea'
import { ErrorState } from './components/ui'
import ui from './components/ui.module.css'
import { AddressPage, PaymentPage } from './pages/AddressPaymentPages'
import { AskPage } from './pages/AskPage'
import { ChatPage } from './pages/ChatPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { HelpPage, HowToPage, LegalPage, PrivacyPage, PublicFrame, RestrictionsPage, SafetyPage, TermsPage } from './pages/InfoPages'
import { IntentDetailPage } from './pages/IntentDetailPage'
import { ItemDetailPage } from './pages/ItemDetailPage'
import { LoginPage } from './pages/LoginPage'
import { MyPage } from './pages/MyPage'
import { NegotiationPage } from './pages/NegotiationPage'
import { OrdersPage } from './pages/OrdersPage'
import { PartnerProfilePage } from './pages/PartnerProfilePage'
import { NotificationsPage } from './pages/NotificationsPage'
import { NotFound } from './pages/Placeholder'
import { ProfileEditPage } from './pages/ProfileEditPage'
import { PurchaseDonePage } from './pages/PurchaseDonePage'
import { RatingsPage } from './pages/RatingsPage'
import { RedoPage } from './pages/RedoPage'
import { SellChatPage } from './pages/SellChatPage'
import { SellsPage, WantsPage } from './pages/SideTabPage'
import { AccountSettingsPage, LanguageSettingsPage, ThemeSettingsPage } from './pages/SettingsPages'
import { TodosPage } from './pages/TodosPage'
import { TopPage } from './pages/TopPage'
import { TradePage } from './pages/TradePage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import { WantChatPage, WantEditPage } from './pages/WantChatPage'
import { texts } from './texts'

function Screens() {
  const a = useAuth()

  if (a.status === 'loading')
    return (
      <ScrollArea>
        <AgentLoading label={texts.common.loading} />
      </ScrollArea>
    )
  // ログイン直後の読み込みに失敗したとき。やり直すか、ログアウトして入り直せる
  if (a.status === 'error')
    return (
      <ScrollArea>
        <ErrorState message={`${texts.errors.startFailed}${a.message}`} onRetry={a.retry}>
          <button type="button" className={ui.buttonOutline} onClick={() => void a.logout()}>
            {texts.mypage.logout}
          </button>
        </ErrorState>
      </ScrollArea>
    )
  // メールアドレスの確認が済むまでは、確認の案内だけ（規約などは読める）
  if (a.status === 'needsVerification') {
    return (
      <ScrollArea>
        <Routes>
          <Route path="/legal/terms" element={<PublicFrame><TermsPage /></PublicFrame>} />
          <Route path="/legal/privacy" element={<PublicFrame><PrivacyPage /></PublicFrame>} />
          <Route path="*" element={<VerifyEmailPage />} />
        </Routes>
      </ScrollArea>
    )
  }
  if (a.status !== 'ready') {
    return (
      <ScrollArea>
        <Routes>
          <Route index element={<TopPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/help" element={<PublicFrame><HelpPage /></PublicFrame>} />
          <Route path="/help/restrictions" element={<PublicFrame><RestrictionsPage /></PublicFrame>} />
          <Route path="/help/safety" element={<PublicFrame><SafetyPage /></PublicFrame>} />
          <Route path="/legal" element={<PublicFrame><LegalPage base="/legal" /></PublicFrame>} />
          <Route path="/legal/terms" element={<PublicFrame><TermsPage /></PublicFrame>} />
          <Route path="/legal/privacy" element={<PublicFrame><PrivacyPage /></PublicFrame>} />
          <Route path="/guide" element={<PublicFrame><HowToPage /></PublicFrame>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ScrollArea>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="wants" element={<WantsPage />} />
        <Route path="sells" element={<SellsPage />} />
        <Route path="mypage" element={<MyPage />} />

        <Route path="want/new" element={<WantChatPage />} />
        <Route path="sell/new" element={<SellChatPage />} />
        <Route path="ask" element={<AskPage />} />
        <Route path="intents/:id" element={<IntentDetailPage />} />
        <Route path="intents/:id/edit" element={<WantEditPage />} />
        <Route path="items/:id" element={<ItemDetailPage />} />

        <Route path="negotiations/:id" element={<NegotiationPage />} />
        <Route path="negotiations/:id/checkout" element={<CheckoutPage />} />
        <Route path="negotiations/:id/redo" element={<RedoPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<TradePage />} />
        <Route path="orders/:id/done" element={<PurchaseDonePage />} />
        <Route path="messages/:id" element={<ChatPage />} />
        <Route path="messages/:id/partner" element={<PartnerProfilePage />} />

        <Route path="mypage/ratings" element={<RatingsPage />} />
        <Route path="mypage/profile" element={<ProfileEditPage />} />
        <Route path="mypage/address" element={<AddressPage />} />
        <Route path="mypage/payment" element={<PaymentPage />} />
        <Route path="mypage/settings/account" element={<AccountSettingsPage />} />
        <Route path="mypage/settings/language" element={<LanguageSettingsPage />} />
        <Route path="mypage/settings/theme" element={<ThemeSettingsPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="help/restrictions" element={<RestrictionsPage />} />
        <Route path="help/safety" element={<SafetyPage />} />
        <Route path="legal" element={<LegalPage base="/legal" />} />
        <Route path="legal/terms" element={<TermsPage />} />
        <Route path="legal/privacy" element={<PrivacyPage />} />
        <Route path="guide" element={<HowToPage />} />

        {/* 前の画面の URL（お知らせのメールのリンクなど）から来たときの行き先 */}
        <Route path="negotiations/:id/review" element={<NegotiationPage />} />
        <Route path="agent" element={<Navigate to="/wants" replace />} />
        <Route path="intents" element={<Navigate to="/wants" replace />} />
        <Route path="intents/new" element={<Navigate to="/want/new" replace />} />
        <Route path="items" element={<Navigate to="/sells" replace />} />
        <Route path="items/new" element={<Navigate to="/sell/new" replace />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="messages" element={<Navigate to="/wants" replace />} />
        <Route path="todos" element={<TodosPage />} />
        <Route path="guide/sell" element={<Navigate to="/guide" replace />} />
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
