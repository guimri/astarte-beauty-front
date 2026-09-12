/* Vendas eletrônicas: RF0033, RF0038, RF0039, RF0040, RN0028, RN0038, RN0039, RN0040. */

import type {
  Address,
  Cart,
  Order,
  OrderItem,
  OrderStatus,
  Pagamento,
} from './types'

export function generateOrderNumber(orders: Order[]): string {
  return `PED-${String(orders.length + 1).padStart(5, '0')}`
}

export function cartToOrderItems(cart: Cart): OrderItem[] {
  return cart.itens.map((item) => ({
    productId: item.product.id,
    nome: item.product.nome,
    marca: item.product.marca,
    categorias: [...item.product.categorias],
    precoUnitario: item.product.preco,
    quantidade: item.quantidade,
    quantidadeTrocada: 0,
  }))
}

/* RF0038 - após a finalização o status da compra deve ser EM PROCESSAMENTO */
export function createOrder(
  orders: Order[],
  customerId: string,
  itens: OrderItem[],
  enderecoEntrega: Address,
  subtotal: number,
  frete: number,
  pagamento: Pagamento
): Order {
  const agora = new Date().toISOString()

  return {
    id: crypto.randomUUID(),
    numero: generateOrderNumber(orders),
    customerId,
    itens,
    enderecoEntrega,
    subtotal: Number(subtotal.toFixed(2)),
    frete: Number(frete.toFixed(2)),
    total: Number((subtotal + frete).toFixed(2)),
    pagamento,
    status: 'EM PROCESSAMENTO',
    dataCriacao: agora,
    historico: [{ status: 'EM PROCESSAMENTO', data: agora, responsavel: 'Cliente' }],
  }
}

export function insertOrder(orders: Order[], order: Order): Order[] {
  return [...orders, order]
}

export function applyStatusChange(
  orders: Order[],
  orderId: string,
  status: OrderStatus,
  responsavel: string
): Order[] {
  return orders.map((order) =>
    order.id === orderId
      ? {
          ...order,
          status,
          historico: [
            ...order.historico,
            { status, data: new Date().toISOString(), responsavel },
          ],
        }
      : order
  )
}

/* RN0038 - resultado da validação da forma de pagamento define APROVADA/REPROVADA */
export function applyAuthorizationResult(
  orders: Order[],
  orderId: string,
  aprovado: boolean,
  mensagem: string
): Order[] {
  const status: OrderStatus = aprovado ? 'APROVADA' : 'REPROVADA'
  const data = new Date().toISOString()

  return orders.map((order) =>
    order.id === orderId
      ? {
          ...order,
          status,
          pagamento: {
            ...order.pagamento,
            autorizacao: { aprovado, mensagem, data },
          },
          historico: [...order.historico, { status, data, responsavel: 'Operadora' }],
        }
      : order
  )
}

/* Transições permitidas ao administrador (RF0039, RF0040, RN0039, RN0040) */
export const ADMIN_STATUS_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  APROVADA: ['EM TRANSPORTE'],
  'EM TRANSPORTE': ['ENTREGUE'],
}

export function getAllowedNextStatus(status: OrderStatus): OrderStatus[] {
  return ADMIN_STATUS_TRANSITIONS[status] ?? []
}

export function applyAdminStatusChange(
  orders: Order[],
  orderId: string,
  novoStatus: OrderStatus,
  responsavel: string
): Order[] {
  return orders.map((order) => {
    if (order.id !== orderId) {
      return order
    }

    if (!getAllowedNextStatus(order.status).includes(novoStatus)) {
      return order
    }

    return {
      ...order,
      status: novoStatus,
      historico: [
        ...order.historico,
        { status: novoStatus, data: new Date().toISOString(), responsavel },
      ],
    }
  })
}

export function canCancelOrder(order: Order): boolean {
  return order.status === 'EM PROCESSAMENTO' || order.status === 'APROVADA'
}

/* RN0043 - somente itens de pedidos ENTREGUE podem receber solicitação de troca */
export function canRequestExchange(order: Order): boolean {
  return (
    order.status === 'ENTREGUE' &&
    order.itens.some((item) => item.quantidade > item.quantidadeTrocada)
  )
}

export function getExchangeableItems(order: Order): OrderItem[] {
  return order.itens.filter((item) => item.quantidade > item.quantidadeTrocada)
}

export function applyExchangedQuantities(
  orders: Order[],
  orderId: string,
  itens: { productId: string; quantidade: number }[]
): Order[] {
  return orders.map((order) =>
    order.id === orderId
      ? {
          ...order,
          itens: order.itens.map((item) => {
            const trocado = itens.find((i) => i.productId === item.productId)
            return trocado
              ? { ...item, quantidadeTrocada: item.quantidadeTrocada + trocado.quantidade }
              : item
          }),
        }
      : order
  )
}

/* Itens ainda reservados/baixados de uma compra, para liberar estoque (RN0028) */
export function orderItemsAsQuantities(order: Order) {
  return order.itens.map((item) => ({
    productId: item.productId,
    quantidade: item.quantidade,
  }))
}

export function findOrder(orders: Order[], orderId: string): Order | undefined {
  return orders.find((order) => order.id === orderId)
}

export function getCustomerOrders(orders: Order[], customerId: string): Order[] {
  return orders
    .filter((order) => order.customerId === customerId)
    .sort((a, b) => b.dataCriacao.localeCompare(a.dataCriacao))
}

export function getStatusTone(
  status: OrderStatus
): 'muted' | 'teal' | 'amber' | 'gold' | 'danger' {
  if (status === 'REPROVADA' || status === 'CANCELADA') {
    return 'danger'
  }
  if (status === 'EM TRANSPORTE') {
    return 'amber'
  }
  if (status === 'EM TROCA' || status === 'TROCA AUTORIZADA' || status === 'TROCADO') {
    return 'gold'
  }
  if (status === 'APROVADA' || status === 'ENTREGUE') {
    return 'teal'
  }
  return 'muted'
}
