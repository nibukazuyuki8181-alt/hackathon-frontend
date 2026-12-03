/** 特集の線画（季節ごとの題材）。知らない名前なら何も出さない */
export function FeatureIcon({ name, size = 56 }: { name: string; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 56 56', fill: 'none', stroke: 'currentColor', strokeWidth: 1, 'aria-hidden': true }
  switch (name) {
    case 'snow':
      return (
        <svg {...p}>
          <path d="M28 6v44M9 17l38 22M9 39l38-22M23 9l5 5 5-5M23 47l5-5 5 5" />
        </svg>
      )
    case 'gift':
      return (
        <svg {...p}>
          <rect x="10" y="22" width="36" height="26" />
          <rect x="7" y="15" width="42" height="7" />
          <path d="M28 15v33M28 15c-4-8-14-8-12-1M28 15c4-8 14-8 12-1" />
        </svg>
      )
    case 'broom':
      return (
        <svg {...p}>
          <path d="M34 6L24 32M14 32h20l4 18H10zM16 40l-2 10M22 40l-1 10M28 40v10M34 40l1 10" />
        </svg>
      )
    case 'bag':
      return (
        <svg {...p}>
          <rect x="12" y="16" width="32" height="32" />
          <path d="M22 16v-6h12v6M12 28h32" />
        </svg>
      )
    case 'book':
      return (
        <svg {...p}>
          <path d="M8 14c8-3 14-3 20 2v32c-6-5-12-5-20-2zM48 14c-8-3-14-3-20 2v32c6-5 12-5 20-2z" />
        </svg>
      )
    default:
      return null
  }
}
