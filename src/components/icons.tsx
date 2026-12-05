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

/** チャットのタブ（吹き出し） */
export const ChatIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.3-4.1A8 8 0 1 1 20 11.5z" />
  </svg>
)

export const PersonIcon = ({ size = 22 }: Props) => (
  <svg {...base(size, 1.7)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
)

/** エージェントのタブ（キャラクターの輪郭） */
export const AgentTabIcon = ({ size = 22 }: Props) => (
  <svg width={size} height={size} viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="28" cy="6" r="3" />
    <path d="M28 9v6" />
    <path d="M46 51V33a18 18 0 1 0-18 18z" />
    <rect x="16.5" y="26" width="23" height="14" rx="7" />
  </svg>
)

export const BackIcon = ({ size = 22 }: Props) => (
  <svg {...base(size)}>
    <path d="M15 6l-6 6 6 6" />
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

/** 使い方を聞く（丸の中のはてな） */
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
