import type { Order, OrderStatus, CartItem, Address } from './types'

export function createOrder(
    customerId: string,
    itens: CartItem[],
    enderecoEntrega: Address,
    total: number,
    cupomUtilizado: string[]
): Order {
    return {
        id: crypto.randomUUID(),
        customerId,
        itens,
        enderecoEntrega,
        total,
        cupomUtilizado,
        status: 'EM ABERTO',
        dataCriacao: new Date().toISOString()
    }
}

export function insertOrder(orders: Order[], order: Order): Order[] {
    return [...orders, order]
}

export function canCancelOrder(order: Order): boolean {
    return order.status === 'EM ABERTO' || order.status === 'EM PROCESSAMENTO'
}

export function canConfirmReceipt(order: Order): boolean {
    return order.status === 'EM TRÂNSITO'
}

export function canRequestExchange(order: Order): boolean {
    return order.status === 'ENTREGUE'
}

export function canShipExchangeItem(order: Order): boolean {
    return order.status === 'TROCA ACEITA'
}

export function applyCancelOrder(orders: Order[], orderId: string): Order[] {
    return orders.map((order) =>
        order.id === orderId && canCancelOrder(order) ? {
            ...order, status: 'CANCELADO' } : order
    )
}

export function applyConfirmReceipt(orders: Order[], orderId: string): Order[] {
    return orders.map((order) =>
        order.id === orderId && canConfirmReceipt(order) ? {
            ...order, status: 'ENTREGUE' } : order
    )
}

export function applyRequestExchange(orders: Order[], orderId: string): Order[] {
    return orders.map((order) =>
        order.id === orderId && canRequestExchange(order)
            ? { ...order, status: 'TROCA SOLICITADA' } : order
    )
}

export function applyShipExchangeItem(orders: Order[], orderId: string): Order[] {
  return orders.map((order) =>
    order.id === orderId && canShipExchangeItem(order)
      ? { ...order, status: 'ITEM ENVIADO' } : order
  )
}

export const ADMIN_STATUS_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
    'EM ABERTO': ['EM PROCESSAMENTO'],
    'EM PROCESSAMENTO': ['PAGAMENTO REALIZADO'],
    'PAGAMENTO REALIZADO': ['EM TRÂNSITO'],
    'EM TRÂNSITO': ['ENTREGUE'],
    'TROCA SOLICITADA': ['TROCA ACEITA', 'TROCA NEGADA'],
    'ITEM ENVIADO': ['ITEM RECEBIDO'],
    'ITEM RECEBIDO': ['TROCA PROCESSADA']
}

export function getAllowedNextStatus (status: OrderStatus): OrderStatus[] {
    return ADMIN_STATUS_TRANSITIONS[status] ?? []
}

export function applyAdminStatusChange (
    orders: Order[],
    orderId: string,
    novoStatus: OrderStatus
): Order[] {
    return orders.map((order) =>{
        if (order.id !== orderId){
            return order
        }

        const permitido = getAllowedNextStatus(order.status).includes(novoStatus)
        return permitido ? { ...order, status: novoStatus} : order
    })
}

export function getStatusTone(status: OrderStatus): 'muted' | 'teal' | 'amber' | 'gold' | 'danger' {
    if (status === 'CANCELADO' || status === 'TROCA NEGADA') {
        return 'danger'
    }
    if (status === 'EM TRÂNSITO' || status === 'ITEM ENVIADO') {
        return 'amber'
    }
    if (
        status === 'TROCA SOLICITADA' ||
        status === 'TROCA ACEITA' ||
        status === 'ITEM RECEBIDO' ||
        status === 'TROCA PROCESSADA'
    ) {
        return 'gold'
    }
    if (status === 'PAGAMENTO REALIZADO' || status === 'ENTREGUE') {
        return 'teal'
    }
    return 'muted'
}
