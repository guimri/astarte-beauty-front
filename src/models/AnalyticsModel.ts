/* A análise gerencial de vendas (RF0055 a RF0057, RN0071 a RN0073, RNF0043 a
   RNF0046) é calculada no backend: ver api/analyticsApi.ts e AdminAnalytics.tsx.
   Aqui resta apenas o apoio à inativação automática de produtos (mock). */

import type { Order, OrderStatus } from './types'

/* compras efetivadas (status posteriores à aprovação do pagamento) */
const STATUS_EFETIVADOS: OrderStatus[] = ['APROVADA', 'EM TRANSPORTE', 'ENTREGUE']

/* Produtos que já tiveram venda efetivada — usado pela inativação automática (RF0013) */
export function getProductsWithSales(orders: Order[]): string[] {
  const ids = new Set<string>()

  orders
    .filter((order) => STATUS_EFETIVADOS.includes(order.status))
    .forEach((order) => order.itens.forEach((item) => ids.add(item.productId)))

  return Array.from(ids)
}
