import { texts } from '../texts/ja'

type Props = {
  /** 表示する高さ（px）。幅は縦横比から決まる */
  height?: number
}

/**
 * サービスのロゴ（public/logo.png、白い背景用の黒い文字）。
 * 暗い背景用の白い文字は public/logo-white.png。ダークモード（発展A3）を作るときに切り替える。
 */
export function Logo({ height = 28 }: Props) {
  return <img src="/logo.png" alt={texts.serviceName} height={height} style={{ height, width: 'auto' }} />
}
