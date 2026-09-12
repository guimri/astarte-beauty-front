/* Notificações ao cliente: RN0032, RN0044, RN0046. */

import type { Notification } from './types'

export function createNotification(
  customerId: string,
  titulo: string,
  mensagem: string
): Notification {
  return {
    id: crypto.randomUUID(),
    customerId,
    titulo,
    mensagem,
    data: new Date().toISOString(),
    lida: false,
  }
}

export function insertNotifications(
  notifications: Notification[],
  novas: Notification[]
): Notification[] {
  return [...notifications, ...novas]
}

export function getCustomerNotifications(
  notifications: Notification[],
  customerId: string
): Notification[] {
  return notifications
    .filter((notification) => notification.customerId === customerId)
    .sort((a, b) => b.data.localeCompare(a.data))
}

export function countUnread(notifications: Notification[], customerId: string): number {
  return notifications.filter(
    (notification) => notification.customerId === customerId && !notification.lida
  ).length
}

export function applyMarkAllAsRead(
  notifications: Notification[],
  customerId: string
): Notification[] {
  return notifications.map((notification) =>
    notification.customerId === customerId ? { ...notification, lida: true } : notification
  )
}
