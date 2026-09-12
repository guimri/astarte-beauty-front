/* Trocas: RF0041 a RF0045, RN0041, RN0042, RN0043, RN0046. */

import type { ExchangeItem, ExchangeRequest, ExchangeStatus, Order } from './types'

export function generateExchangeNumber(exchanges: ExchangeRequest[]): string {
  return `TRC-${String(exchanges.length + 1).padStart(5, '0')}`
}

export type ExchangeSelection = {
  productId: string
  quantidade: number
}

export function buildExchangeItems(order: Order, selecao: ExchangeSelection[]): ExchangeItem[] {
  return selecao
    .filter((item) => item.quantidade > 0)
    .map((item) => {
      const original = order.itens.find((i) => i.productId === item.productId)!
      return {
        productId: item.productId,
        nome: original.nome,
        quantidade: item.quantidade,
        precoUnitario: original.precoUnitario,
      }
    })
}

/* RN0043 - a troca só pode ser pedida sobre itens entregues e ainda não trocados */
export function validateExchangeSelection(order: Order, selecao: ExchangeSelection[]): string[] {
  const erros: string[] = []

  if (order.status !== 'ENTREGUE') {
    erros.push('Somente pedidos com status ENTREGUE podem receber solicitação de troca.')
    return erros
  }

  const itensSelecionados = selecao.filter((item) => item.quantidade > 0)

  if (itensSelecionados.length === 0) {
    erros.push('Selecione ao menos um item para troca.')
  }

  itensSelecionados.forEach((item) => {
    const original = order.itens.find((i) => i.productId === item.productId)

    if (!original) {
      erros.push('Item inexistente no pedido.')
      return
    }

    const disponivel = original.quantidade - original.quantidadeTrocada

    if (item.quantidade > disponivel) {
      erros.push(
        `${original.nome}: é possível trocar no máximo ${disponivel} unidade(s) deste item.`
      )
    }
  })

  return erros
}

/* RN0041 - todo item selecionado gera um pedido de troca com status EM TROCA.
   Se a solicitação cobre toda a compra, a própria compra passa a EM TROCA. */
export function isCompraCompleta(order: Order, itens: ExchangeItem[]): boolean {
  return order.itens.every((item) => {
    const solicitado = itens.find((i) => i.productId === item.productId)?.quantidade ?? 0
    return item.quantidadeTrocada + solicitado >= item.quantidade
  })
}

export function createExchangeRequest(
  exchanges: ExchangeRequest[],
  order: Order,
  itens: ExchangeItem[]
): ExchangeRequest {
  const valor = Number(
    itens.reduce((soma, item) => soma + item.precoUnitario * item.quantidade, 0).toFixed(2)
  )

  return {
    id: crypto.randomUUID(),
    numero: generateExchangeNumber(exchanges),
    orderId: order.id,
    orderNumero: order.numero,
    customerId: order.customerId,
    itens,
    valor,
    compraCompleta: isCompraCompleta(order, itens),
    status: 'EM TROCA',
    dataSolicitacao: new Date().toISOString(),
  }
}

export function insertExchange(
  exchanges: ExchangeRequest[],
  exchange: ExchangeRequest
): ExchangeRequest[] {
  return [...exchanges, exchange]
}

export function applyExchangeStatus(
  exchanges: ExchangeRequest[],
  exchangeId: string,
  status: ExchangeStatus
): ExchangeRequest[] {
  return exchanges.map((exchange) =>
    exchange.id === exchangeId ? { ...exchange, status } : exchange
  )
}

/* RF0044 / RN0042 - confirmação de recebimento: status TROCADO, com a indicação
   de retorno (ou não) dos itens ao estoque. */
export function applyExchangeReceipt(
  exchanges: ExchangeRequest[],
  exchangeId: string,
  retornouEstoque: boolean,
  cupomGeradoId: string
): ExchangeRequest[] {
  return exchanges.map((exchange) =>
    exchange.id === exchangeId
      ? { ...exchange, status: 'TROCADO', retornouEstoque, cupomGeradoId }
      : exchange
  )
}

export function exchangeItemsAsQuantities(exchange: ExchangeRequest) {
  return exchange.itens.map((item) => ({
    productId: item.productId,
    quantidade: item.quantidade,
  }))
}

/* RF0043 - o administrador visualiza todos os pedidos de troca em aberto */
export function getPendingExchanges(exchanges: ExchangeRequest[]): ExchangeRequest[] {
  return exchanges.filter((exchange) => exchange.status !== 'TROCADO' && exchange.status !== 'TROCA NEGADA')
}

export function getCustomerExchanges(
  exchanges: ExchangeRequest[],
  customerId: string
): ExchangeRequest[] {
  return exchanges
    .filter((exchange) => exchange.customerId === customerId)
    .sort((a, b) => b.dataSolicitacao.localeCompare(a.dataSolicitacao))
}

export function getExchangeTone(
  status: ExchangeStatus
): 'muted' | 'teal' | 'amber' | 'gold' | 'danger' {
  if (status === 'TROCA NEGADA') {
    return 'danger'
  }
  if (status === 'TROCADO') {
    return 'teal'
  }
  if (status === 'TROCA AUTORIZADA') {
    return 'gold'
  }
  return 'amber'
}
