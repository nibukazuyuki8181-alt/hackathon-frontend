/** お知らせの API。一覧はエージェントタブ（GET /me/agent の notices）で受け取り、ここでは既読にするだけ */
import { request } from './client'

/** 未読のお知らせをすべて既読にする */
export const markAllRead = () => request<void>('/notifications/read', { method: 'POST' })
