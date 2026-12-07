import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { AuthProvider } from './auth/AuthProvider'
import { AgentLoading } from './components/agent/Agent'
import { AppShell } from './components/AppShell'
import { ScrollArea } from './components/ScrollArea'
import { ErrorState } from './components/ui'
import ui from './components/ui.module.css'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MyPage } from './pages/MyPage'
import { NotFound } from './pages/Placeholder'
import { SellsPage, WantsPage } from './pages/SideTabPage'
import { TopPage } from './pages/TopPage'
import { texts } from './texts'

/*
 * 開いた直後に使う画面（トップ・ログイン・4つのタブ）だけを最初のファイルに入れ、ほかの画面は開いたときに別のファイルから読む（12/7）。
 * 最初に読むファイルを小さくして、開き直したときに早く描くため。使えるようになったら、手が空いたときに残りも先に読んでおく。
 */
const loaders = {
  addressPayment: () => import('./pages/AddressPaymentPages'),
  ask: () => import('./pages/AskPage'),
  chat: () => import('./pages/ChatPage'),
  checkout: () => import('./pages/CheckoutPage'),
  info: () => import('./pages/InfoPages'),
  intentDetail: () => import('./pages/IntentDetailPage'),
  itemDetail: () => import('./pages/ItemDetailPage'),
  negotiation: () => import('./pages/NegotiationPage'),
  notifications: () => import('./pages/NotificationsPage'),
  orders: () => import('./pages/OrdersPage'),
  partner: () => import('./pages/PartnerProfilePage'),
  profileEdit: () => import('./pages/ProfileEditPage'),
  purchaseDone: () => import('./pages/PurchaseDonePage'),
  ratings: () => import('./pages/RatingsPage'),
  redo: () => import('./pages/RedoPage'),
  sellChat: () => import('./pages/SellChatPage'),
  settings: () => import('./pages/SettingsPages'),
  todos: () => import('./pages/TodosPage'),
  trade: () => import('./pages/TradePage'),
  verifyEmail: () => import('./pages/VerifyEmailPage'),
  wantChat: () => import('./pages/WantChatPage'),
}

/** ファイルの中の名前つきの画面を、開いたときに読む画面にする */
function later<M, P extends object>(load: () => Promise<M>, pick: (m: M) => ComponentType<P>) {
  return lazy(async () => ({ default: pick(await load()) }))
}

const AddressPage = later(loaders.addressPayment, (m) => m.AddressPage)
const PaymentPage = later(loaders.addressPayment, (m) => m.PaymentPage)
const AskPage = later(loaders.ask, (m) => m.AskPage)
const ChatPage = later(loaders.chat, (m) => m.ChatPage)
const CheckoutPage = later(loaders.checkout, (m) => m.CheckoutPage)
const HelpPage = later(loaders.info, (m) => m.HelpPage)
const HowToPage = later(loaders.info, (m) => m.HowToPage)
const LegalPage = later(loaders.info, (m) => m.LegalPage)
const PrivacyPage = later(loaders.info, (m) => m.PrivacyPage)
const PublicFrame = later(loaders.info, (m) => m.PublicFrame)
const RestrictionsPage = later(loaders.info, (m) => m.RestrictionsPage)
const SafetyPage = later(loaders.info, (m) => m.SafetyPage)
const TermsPage = later(loaders.info, (m) => m.TermsPage)
const IntentDetailPage = later(loaders.intentDetail, (m) => m.IntentDetailPage)
const ItemDetailPage = later(loaders.itemDetail, (m) => m.ItemDetailPage)
const NegotiationPage = later(loaders.negotiation, (m) => m.NegotiationPage)
const NotificationsPage = later(loaders.notifications, (m) => m.NotificationsPage)
const OrdersPage = later(loaders.orders, (m) => m.OrdersPage)
const PartnerProfilePage = later(loaders.partner, (m) => m.PartnerProfilePage)
const ProfileEditPage = later(loaders.profileEdit, (m) => m.ProfileEditPage)
const PurchaseDonePage = later(loaders.purchaseDone, (m) => m.PurchaseDonePage)
const RatingsPage = later(loaders.ratings, (m) => m.RatingsPage)
const RedoPage = later(loaders.redo, (m) => m.RedoPage)
const SellChatPage = later(loaders.sellChat, (m) => m.SellChatPage)
const AccountSettingsPage = later(loaders.settings, (m) => m.AccountSettingsPage)
const LanguageSettingsPage = later(loaders.settings, (m) => m.LanguageSettingsPage)
const ThemeSettingsPage = later(loaders.settings, (m) => m.ThemeSettingsPage)
const TodosPage = later(loaders.todos, (m) => m.TodosPage)
const TradePage = later(loaders.trade, (m) => m.TradePage)
const VerifyEmailPage = later(loaders.verifyEmail, (m) => m.VerifyEmailPage)
const WantChatPage = later(loaders.wantChat, (m) => m.WantChatPage)
const WantEditPage = later(loaders.wantChat, (m) => m.WantEditPage)

/** 使えるようになったら、手が空いたときに残りの画面も読んでおく（次に開く画面を待たせない） */
function usePreloadPages(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    // 最初の画面の中身・文字の形を読むのと回線を取り合わないように、少し待ってから読む
    const run = () => {
      for (const load of Object.values(loaders)) void load().catch(() => {})
    }
    let idle = 0
    const timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(run, { timeout: 3000 })
      else run()
    }, 4000)
    return () => {
      window.clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [enabled])
}

/** 画面のファイルを読んでいる間（読み込み中の表示と同じ） */
const pageFallback = <AgentLoading label={texts.common.loading} />

function Screens() {
  const a = useAuth()
  usePreloadPages(a.status === 'ready')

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
        <Suspense fallback={pageFallback}>
          <Routes>
            <Route path="/legal/terms" element={<PublicFrame><TermsPage /></PublicFrame>} />
            <Route path="/legal/privacy" element={<PublicFrame><PrivacyPage /></PublicFrame>} />
            <Route path="*" element={<VerifyEmailPage />} />
          </Routes>
        </Suspense>
      </ScrollArea>
    )
  }
  if (a.status !== 'ready') {
    return (
      <ScrollArea>
        <Suspense fallback={pageFallback}>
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
        </Suspense>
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
