/** 線のアイコン（UI案と同じ形）。色は文字色に合わせる */
type Props = { size?: number }

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.1,
  'aria-hidden': true,
})

export const HomeIcon = ({ size = 24 }: Props) => (
  <svg {...base(size)}>
    <path d="M3 11l9-8 9 8v9h-6v-6H9v6H3z" />
  </svg>
)

export const SearchPlusIcon = ({ size = 24 }: Props) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="6" />
    <path d="M20 20l-4.5-4.5M8.5 11h5M11 8.5v5" />
  </svg>
)

export const CameraIcon = ({ size = 24 }: Props) => (
  <svg {...base(size)}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
)

export const PersonIcon = ({ size = 24 }: Props) => (
  <svg {...base(size)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
  </svg>
)

export const BellIcon = ({ size = 22 }: Props) => (
  <svg {...base(size)}>
    <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </svg>
)

/** やることリスト（チェックマーク） */
/** やることリスト: 黒い枠の中（白）にチェック */
export const ChecklistIcon = ({ size = 24 }: Props) => (
  <svg {...base(size)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="1.5" fill="#fff" />
    <path d="M7.5 12.5l3 3 6-7" />
  </svg>
)
