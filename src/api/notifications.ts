/** お知らせの API */
import { request } from './client'

export type NotificationType =
  | 'buyer_found'
  | 'item_found'
  | 'agreed'
  | 'redo_requested'
  | 'completed'
  | 'failed'
  | 'declined'
  | 'expired'
  | 'shipped'

export type AppNotification = { id: number; type: NotificationType; ref_id: number; link: string; read: boolean; created_at: string }

export const listNotifications = () => request<AppNotification[]>('/notifications')
export const unreadCount = () => request<{ count: number }>('/notifications/unread')
export const markAllRead = () => request<void>('/notifications/read', { method: 'POST' })
