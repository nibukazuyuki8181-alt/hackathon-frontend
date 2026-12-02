/**
 * 画面の文言。言い回しの変更はこのファイルだけで済むようにする（UIの原則）。
 * 「AI」「エージェント」という言葉は使わない。
 */
export const texts = {
  serviceName: 'wanted',
  tagline: '出品した商品が、自分で買い手を探して金額を相談します',

  tabs: {
    home: 'ホーム',
    intents: '探しもの',
    items: '出品',
    mypage: 'マイページ',
  },

  login: {
    title: 'ログイン',
    signupTitle: '会員登録',
    email: 'メールアドレス',
    password: 'パスワード',
    passwordHint: '6文字以上',
    displayName: 'ニックネーム',
    displayNameHint: '取引の相手に表示されます',
    submit: 'ログイン',
    signupSubmit: '登録する',
    toSignup: '会員登録（無料）',
    toLogin: 'ログインはこちら',
    firstTime: 'はじめての方',
    haveAccount: 'アカウントをお持ちの方',
    demo: 'デモ用アカウントで試す',
    profileTitle: 'ニックネームの登録',
    profileLead: '最後に、取引の相手に表示するニックネームを決めてください',
  },

  home: {
    title: 'ホーム',
    addIntent: '探しものを追加',
    addItem: '商品を出品する',
    empty: 'まだ取引はありません',
  },

  intents: { title: '探しもの', empty: 'まだ探しものはありません' },
  items: { title: '出品した商品', empty: 'まだ出品した商品はありません' },

  mypage: {
    title: 'マイページ',
    trades: '取引',
    needsReview: '確認が必要な取引',
    bought: '購入した商品',
    sold: '出品した商品',
    account: 'アカウント',
    messages: 'メッセージ',
    logout: 'ログアウト',
    demoBadge: 'デモ用',
  },

  common: {
    loading: '読み込んでいます…',
    notFound: 'ページが見つかりません',
    backHome: 'ホームへ戻る',
    comingSoon: 'この画面は準備中です',
  },

  errors: {
    network: 'サーバーに接続できませんでした。通信環境を確認してください',
    unknown: 'うまく処理できませんでした。時間をおいてもう一度お試しください',
    invalidCredential: 'メールアドレスかパスワードが違います',
    emailInUse: 'このメールアドレスはすでに登録されています',
    weakPassword: 'パスワードは6文字以上にしてください',
    invalidEmail: 'メールアドレスの形式が正しくありません',
    tooMany: '試行回数が多すぎます。しばらくしてからお試しください',
    required: '入力してください',
  },
} as const
