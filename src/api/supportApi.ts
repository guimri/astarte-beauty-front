import { http } from './http'
import type { Notification, SystemParams } from '../models/types'

/* Notificações ao cliente (RN0032, RN0044, RN0046) */
export type RemoteNotification = {
  id: string
  titulo: string
  mensagem: string
  data: string
  lida: boolean
}

export function toNotification(remoto: RemoteNotification, customerId: string): Notification {
  return { ...remoto, customerId }
}

export const notificationsApi = {
  listar: (clienteId: string) => http.get<RemoteNotification[]>(`/api/clientes/${clienteId}/notificacoes`),

  marcarComoLidas: (clienteId: string) => http.patch<void>(`/api/clientes/${clienteId}/notificacoes/lidas`),
}

/* Parâmetros do sistema (RF0013, RN0034, RN0044, RN0072) */
export const paramsApi = {
  consultar: () => http.get<SystemParams>('/api/admin/parametros'),

  alterar: (params: SystemParams) => http.put<SystemParams>('/api/admin/parametros', params),
}
