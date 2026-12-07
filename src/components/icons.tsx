/** 線のアイコン（UI案と同じ形）。色は文字色に合わせる */
type Props = { size?: number }

const base = (size: number, width = 1.8) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: width,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
})

/** タブのアイコンは、線ではなく面で描く（塗り）。色は文字色に合わせる */
const solid = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'currentColor',
  'aria-hidden': true,
})

type TabProps = Props & { filled?: boolean }

/** タブのアイコンは、選ばれていないときは線、選ばれているときは面で描く */

/** bot のタブ（キャラクターの顔: アンテナ・顔・2つの目） */
export const BotTabIcon = ({ size = 24, filled }: TabProps) =>
  filled ? (
    <svg {...solid(size)}>
      <circle cx="12" cy="2.2" r="1.7" />
      <rect x="11.2" y="2.8" width="1.6" height="2.8" />
      <path
        fillRule="evenodd"
        d="M21.4 23v-9.4a9.4 9.4 0 1 0-9.4 9.4zM7.5 12.4a1.55 1.55 0 0 1 3.1 0v2.6a1.55 1.55 0 0 1-3.1 0zM13.4 12.4a1.55 1.55 0 0 1 3.1 0v2.6a1.55 1.55 0 0 1-3.1 0z"
      />
    </svg>
  ) : (
    <svg {...base(size, 1.7)}>
      <circle cx="12" cy="2.3" r="1" />
      <path d="M12 3.3v2" />
      <path d="M20.5 22.2v-8.4a8.5 8.5 0 1 0-8.5 8.4z" />
      <path d="M9.2 12.5v2.6M14.8 12.5v2.6" strokeWidth={2.2} />
    </svg>
  )

/** 探すのタブ（虫めがね） */
export const SearchTabIcon = ({ size = 24, filled }: TabProps) => (
  <svg {...base(size, filled ? 2.6 : 1.7)}>
    <circle cx="10.6" cy="10.6" r="6.9" />
    <path d="M15.8 15.8l5 5" />
  </svg>
)

/** 売るのタブ（値札） */
export const TagTabIcon = ({ size = 24, filled }: TabProps) =>
  filled ? (
    <svg {...solid(size)}>
      <path
        fillRule="evenodd"
        d="M4.6 2.5h6.6a2 2 0 0 1 1.4.6l8.6 8.6a2 2 0 0 1 0 2.8l-6.7 6.7a2 2 0 0 1-2.8 0l-8.6-8.6a2 2 0 0 1-.6-1.4V4.6a2.1 2.1 0 0 1 2.1-2.1zM7.9 6a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8z"
      />
    </svg>
  ) : (
    <svg {...base(size, 1.7)}>
      <path d="M4.8 3.3h6.3a1.6 1.6 0 0 1 1.1.5l8.3 8.3a1.6 1.6 0 0 1 0 2.3l-6.1 6.1a1.6 1.6 0 0 1-2.3 0l-8.3-8.3a1.6 1.6 0 0 1-.5-1.1V4.8a1.5 1.5 0 0 1 1.5-1.5z" />
      <circle cx="8" cy="8" r="1.2" />
    </svg>
  )

/** マイページのタブ（人） */
export const PersonTabIcon = ({ size = 24, filled }: TabProps) =>
  filled ? (
    <svg {...solid(size)}>
      <circle cx="12" cy="7.2" r="4.7" />
      <path d="M12 13.6c-4.6 0-8.2 2.5-9.1 6.3a1.7 1.7 0 0 0 1.7 2.1h14.8a1.7 1.7 0 0 0 1.7-2.1c-.9-3.8-4.5-6.3-9.1-6.3z" />
    </svg>
  ) : (
    <svg {...base(size, 1.7)}>
      <circle cx="12" cy="7.6" r="4.1" />
      <path d="M3.8 21c.9-3.9 4.2-6.1 8.2-6.1s7.3 2.2 8.2 6.1" />
    </svg>
  )

export const BackIcon = ({ size = 22 }: Props) => (
  <svg {...base(size)}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
)

/** 行の右端の「開く」の印 */
export const ChevronIcon = ({ size = 16 }: Props) => (
  <svg {...base(size, 2)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
)

export const CameraIcon = ({ size = 20 }: Props) => (
  <svg {...base(size, 1.6)}>
    <rect x="3.5" y="6" width="17" height="13" rx="2" />
    <path d="M9 6l1.5-2h3L15 6" />
    <circle cx="12" cy="12.5" r="3" />
  </svg>
)

export const SearchIcon = ({ size = 17 }: Props) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </svg>
)

/** 商品を売る（枠の中の商品を読み取る形） */
export const ScanIcon = ({ size = 17 }: Props) => (
  <svg {...base(size)}>
    <path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3" />
    <path d="M8 12h8" />
  </svg>
)

/** アプリの使い方（丸の中のはてな） */
export const HelpIcon = ({ size = 17 }: Props) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8" />
    <path d="M12 16.6v.1" />
  </svg>
)

/** 送る（上向きの矢印） */
export const SendIcon = ({ size = 18 }: Props) => (
  <svg {...base(size, 2.2)}>
    <path d="M12 19V5" />
    <path d="M6 11l6-6 6 6" />
  </svg>
)

/** 音声で入力（マイク） */
export const MicIcon = ({ size = 20 }: Props) => (
  <svg {...base(size, 1.6)}>
    <rect x="9" y="3.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
    <path d="M12 18v2.5" />
  </svg>
)

/** 録音を止める（塗った四角） */
export const StopIcon = ({ size = 16 }: Props) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="5" y="5" width="14" height="14" rx="3" />
  </svg>
)

export const PlusIcon = ({ size = 22 }: Props) => (
  <svg {...base(size)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

/** キラキラ（AI が文案を出す） */
export const SparkIcon = ({ size = 18 }: Props) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
    <path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  </svg>
)

export const CloseIcon = ({ size = 14 }: Props) => (
  <svg {...base(size, 2)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const CheckIcon = ({ size = 40 }: Props) => (
  <svg {...base(size, 2.2)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

export const AlertIcon = ({ size = 18 }: Props) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.5v.5" />
  </svg>
)

/** やることリスト（枠の中のチェック） */
export const ChecklistIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M8 12.5l2.8 2.8L16 9.5" />
  </svg>
)

/** お知らせ（ベル） */
export const BellIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </svg>
)

/* マイページの行のアイコン（線の太さはベル・やることリストと同じ） */

/** 取引の履歴（レシート） */
export const ReceiptIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z" />
    <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
  </svg>
)

/** 評価（星） */
export const StarIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />
  </svg>
)

/** アカウント（人） */
export const PersonIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <circle cx="12" cy="8.5" r="4" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </svg>
)

/** メール（封筒） */
export const MailIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
    <path d="M4 7l8 6 8-6" />
  </svg>
)

/** 言語（地球） */
export const GlobeIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z" />
  </svg>
)

/** 画面の色（半分を塗った丸） */
export const ThemeIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none" />
  </svg>
)

/** 使い方（開いた本） */
export const BookIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M12 6.5c-1.8-1.4-4.6-2-8-1.5v13c3.4-.5 6.2.1 8 1.5 1.8-1.4 4.6-2 8-1.5V5c-3.4-.5-6.2.1-8 1.5z" />
    <path d="M12 6.5v13" />
  </svg>
)

/** 規約・ポリシー（文書） */
export const DocumentIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z" />
    <path d="M14 3.5V8h4.5M9 12.5h6M9 16h6" />
  </svg>
)

/** ログアウト（扉から出る矢印） */
export const LogoutIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M10 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H10" />
    <path d="M14 8l4 4-4 4M18 12H9.5" />
  </svg>
)
