import { http } from './http'
import type { Order, OrderStatus, TipoCupom } from '../models/types'
import type { AddressPayload, CardPayload, RemoteCupom } from './profileApi'

/* RF0034 - frete calculado no backend */
export type ShippingQuote = {
  valor: number
  regiao: string
  prazoDias: number
  pesoKg: number
}

/* RF0035/RF0036 - cada alocação é um cartão do perfil OU um cartão novo,
   que pode ou não ser incorporado ao perfil */
export type CardAllocationPayload = {
  cartaoId?: string
  novoCartao?: CardPayload
  incorporarAoPerfil?: boolean
  valor: number
}

export type CheckoutPayload = {
  enderecoId?: string
  novoEndereco?: AddressPayload
  incorporarEnderecoAoPerfil?: boolean
  cupomIds: string[]
  alocacoesCartao: CardAllocationPayload[]
}

/* Espelha o OrderResponse do backend */
export type RemoteOrder = {
  id: string
  numero: string
  itens: {
    productId: string
    nome: string
    marca: string
    categorias: string[]
    precoUnitario: number
    quantidade: number
  }[]
  enderecoEntrega: {
    nomeEndereco: string
    tipoResidencia: string
    tipoLogradouro: string
    logradouro: string
    numero: string
    bairro: string
    cep: string
    cidade: string
    estado: string
    pais: string
  }
  subtotal: number
  frete: number
  total: number
  cupons: { cupomId: string; codigo: string; tipo: TipoCupom; valor: number }[]
  cartoes: { cartaoId?: string; bandeira: string; ultimosDigitos: string; valor: number }[]
  cupomTrocaGerado?: RemoteCupom
  status: string
  dataCriacao: string
  historico: { status: string; data: string; responsavel: string }[]
}

/* O enum do backend usa underscore (EM_PROCESSAMENTO); a interface e o DRS
   usam o nome com espaço (EM PROCESSAMENTO). */
export function toOrderStatus(status: string): OrderStatus {
  return status.replace(/_/g, ' ') as OrderStatus
}

/* Converte para o formato de Order usado pelas telas do cliente */
export function toOrder(remoto: RemoteOrder, customerId: string): Order {
  return {
    id: remoto.id,
    numero: remoto.numero,
    customerId,
    itens: remoto.itens.map((item) => ({ ...item, quantidadeTrocada: 0 })),
    enderecoEntrega: { ...remoto.enderecoEntrega, id: '', tipos: ['ENTREGA'] },
    subtotal: remoto.subtotal,
    frete: remoto.frete,
    total: remoto.total,
    pagamento: {
      cupons: remoto.cupons,
      cartoes: remoto.cartoes.map((cartao) => ({
        cartaoId: cartao.cartaoId ?? '',
        bandeira: cartao.bandeira,
        final: cartao.ultimosDigitos,
        valor: cartao.valor,
      })),
      cupomTrocaGeradoId: remoto.cupomTrocaGerado?.id,
    },
    status: toOrderStatus(remoto.status),
    dataCriacao: remoto.dataCriacao,
    historico: remoto.historico.map((evento) => ({ ...evento, status: toOrderStatus(evento.status) })),
  }
}

const base = (clienteId: string) => `/api/clientes/${clienteId}`

export const shippingApi = {
  porEndereco: (clienteId: string, enderecoId: string) =>
    http.get<ShippingQuote>(`${base(clienteId)}/frete?enderecoId=${enderecoId}`),

  porCep: (clienteId: string, cep: string) =>
    http.get<ShippingQuote>(`${base(clienteId)}/frete?cep=${encodeURIComponent(cep)}`),
}

export const ordersApi = {
  listar: (clienteId: string) => http.get<RemoteOrder[]>(`${base(clienteId)}/pedidos`),

  /* RF0033/RF0038 */
  finalizar: (clienteId: string, payload: CheckoutPayload) =>
    http.post<RemoteOrder>(`${base(clienteId)}/pedidos`, payload),
}
