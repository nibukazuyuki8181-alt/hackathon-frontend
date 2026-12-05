import { texts } from '../texts'

type Props = {
  /** 表示する高さ（px）。幅は縦横比から決まる */
  height?: number
}

/**
 * サービスのロゴ。濃い地では白い文字の版（public/logo-white.png）、白基調では黒い文字の版（public/logo.png）。
 * 画面の色はその場で切り替わるので、両方を置いて CSS で片方だけ見せる（index.css の .logo-on-dark / .logo-on-light）。
 */
export function Logo({ height = 24 }: Props) {
  const width = Math.round((height * 1020) / 254)
  const style = { height, width: 'auto' }
  return (
    <>
      <img className="logo-on-dark" src="/logo-white.png" alt={texts.serviceName} width={width} height={height} style={style} />
      <img className="logo-on-light" src="/logo.png" alt={texts.serviceName} width={width} height={height} style={style} />
    </>
  )
}
