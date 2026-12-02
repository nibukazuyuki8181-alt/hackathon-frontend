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

  items: {
    title: '出品した商品',
    empty: 'まだ出品した商品はありません',
    add: '商品を出品する',
    /** 商品を主語にした状態の文。status と accept_offers から選ぶ */
    status: {
      active: 'この商品の買い手を探しています',
      paused: '売却の打診を止めています',
      negotiating: '買い手が見つかり、金額を相談しています',
      sold: '売れました',
    },
    statusShort: {
      active: '買い手を探しています',
      paused: '停止中',
      negotiating: '金額を相談しています',
      sold: '売れました',
    },
  },

  sell: {
    title: '出品する',
    photos: '写真',
    photoKinds: { main: '本体', label: '型番ラベル', damage: '傷・汚れ', accessory: '付属品' },
    photoRequired: '必須',
    photoRemove: '写真を外す',
    photoUploading: '送信中…',
    photoFailed: '写真を送れませんでした',
    labelPhotoHint: '型番ラベルの写真があると、型番や出力が読み取れて買い手が見つかりやすくなります。シリアル番号（S/N）が写っている場合は隠してください',
    item: '商品',
    analyzing: '写真を読み取っています…',
    analyzeFailed: '写真を読み取れませんでした。項目は手で入力できます',
    name: '商品名',
    category: 'カテゴリ',
    condition: '商品の状態',
    otherAttributes: 'そのほかの項目',
    notEntered: '未入力',
    sources: { photo: '写真から', description: '説明から', user: '' },
    inferredSuffix: '（推定）',
    description: '説明（自由に書けます）',
    descriptionPlaceholder: '使った期間、付属品、気になる点など',
    hint: '写真や説明から読み取れた項目は自動で入力されます。型番・傷や汚れ・付属品がそろうほど、買い手が見つかりやすくなります。',
    price: '価格',
    minPrice: 'これ以上なら売る',
    minPriceHint: '300円以上。この金額は買い手には見えません',
    style: '交渉の進め方',
    submit: '出品する',
    submitting: '出品しています…',
    needPhoto: '本体の写真を追加してください',
    needName: '商品名を入力してください',
    needPrice: '「これ以上なら売る」金額を入力してください',
    multipleItems: '写真に商品が複数写っているようです。1つの商品だけを写してください',
    prohibited: 'この商品は出品できない可能性があります',
  },

  styles: {
    quick: { label: '早くまとめる', description: '早めに歩み寄って、短い時間でまとめます' },
    balanced: { label: 'バランス', description: '金額と早さのどちらにも偏らずに進めます' },
    firm: { label: 'じっくり交渉', description: '少しずつ歩み寄り、より良い金額を目指します' },
  },

  conditions: {
    new: '新品・未使用',
    like_new: '未使用に近い',
    good: '目立った傷や汚れなし',
    fair: 'やや傷や汚れあり',
    poor: '傷や汚れあり',
    bad: '全体的に状態が悪い',
  },

  /** 項目のキーの表示名（バックエンドのカテゴリの attribute_keys と対応） */
  attributes: {
    brand: 'ブランド',
    model: '型番',
    max_output_w: '最大出力(W)',
    ports: 'ポート数',
    capacity_mah: '容量(mAh)',
    connection: '接続方式',
    noise_cancelling: 'ノイズキャンセリング',
    lens_included: 'レンズの有無',
    sensor_size: 'センサーサイズ',
    device_type: '種類',
    storage_gb: 'ストレージ容量(GB)',
    capacity_l: '容量(L)',
    color: '色',
    material: '素材',
    damage: '傷や汚れ',
    accessories: '付属品',
  } as Record<string, string>,

  itemDetail: {
    situation: '状況',
    photos: '写真',
    details: '商品の情報',
    settings: '設定',
    acceptOffers: '売却の打診を受ける',
    save: '保存する',
    saved: '保存しました',
    delete: '削除する',
    deleteConfirm: 'この商品を削除しますか？交渉中の場合は取り消されます',
    deleted: '削除しました',
    negotiatingLocked: '交渉中は金額などを変更できません',
  },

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
    back: '戻る',
    yen: '円',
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
