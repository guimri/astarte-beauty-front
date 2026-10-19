import { http } from './http'
import type { ExchangeRequest, ExchangeStatus } from '../models/types'
import type { RemoteCupom } from './profileApi'

/* Espelha o ExchangeResponse do backend (RF0041 a RF0045) */
export type RemoteExchange = {
  id: string
  numero: string
  pedidoId: string
  pedidoNumero: string
  clienteId: string
  clienteNome: string
  itens: { productId: string; nome: string; quantidade: number; precoUnitario: number }[]
  valor: number
  compraCompleta: boolean
  status: string
  dataSolicitacao: string
  dataAvaliacao?: string
  dataRecebimento?: string
  retornouEstoque?: boolean
  cupomGerado?: RemoteCupom
}

/* O enum do backend usa underscore (TROCA_AUTORIZADA); a tela usa o nome do DRS */
export function toExchangeStatus(status: string): ExchangeStatus {
  return status.replace(/_/g, ' ') as ExchangeStatus
}

export function toExchange(remoto: RemoteExchange): ExchangeRequest {
  return {
    id: remoto.id,
    numero: remoto.numero,
    orderId: remoto.pedidoId,
    orderNumero: remoto.pedidoNumero,
    customerId: remoto.clienteId,
    itens: remoto.itens,
    valor: remoto.valor,
    compraCompleta: remoto.compraCompleta,
    status: toExchangeStatus(remoto.status),
    dataSolicitacao: remoto.dataSolicitacao,
    retornouEstoque: remoto.retornouEstoque,
    cupomGeradoId: remoto.cupomGerado?.id,
  }
}

export const exchangesApi = {
  /* RF0041 - itens e quantidades da compra a trocar */
  solicitar: (clienteId: string, pedidoId: string, itens: { productId: string; quantidade: number }[]) =>
    http.post<RemoteExchange>(`/api/clientes/${clienteId}/pedidos/${pedidoId}/trocas`, { itens }),

  listarDoCliente: (clienteId: string) => http.get<RemoteExchange[]>(`/api/clientes/${clienteId}/trocas`),

  /* RF0043 */
  listar: (status?: string) =>
    http.get<RemoteExchange[]>(`/api/admin/trocas${status ? `?status=${status.replace(/ /g, '_')}` : ''}`),

  /* RF0042 */
  avaliar: (trocaId: string, autorizar: boolean) =>
    http.patch<RemoteExchange>(`/api/admin/trocas/${trocaId}/autorizacao`, { autorizar }),

  /* RF0044 / RF0045 */
  confirmarRecebimento: (trocaId: string, retornarAoEstoque: boolean) =>
    http.patch<RemoteExchange>(`/api/admin/trocas/${trocaId}/recebimento`, { retornarAoEstoque }),
}
