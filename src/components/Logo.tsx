import { texts } from '../texts'

type Props = {
  /** 表示する高さ（px）。幅は縦横比から決まる */
  height?: number
}

/** サービスのロゴ。濃い地に置くので、白い文字の版（public/logo-white.png）を使う */
export function Logo({ height = 24 }: Props) {
  return <img src="/logo-white.png" alt={texts.serviceName} width={Math.round((height * 1020) / 254)} height={height} style={{ height, width: 'auto' }} />
}
