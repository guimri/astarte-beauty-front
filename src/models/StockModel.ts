/* Controle de estoque: RF0051, RF0053, RF0054, RN0050, RN0051, RN0061, RN0062, RNF0064. */

import type { Product } from './types'


export type QuantidadePorProduto = { productId: string; quantidade: number }

export function applyReleaseReserve(
  products: Product[],
  itens: QuantidadePorProduto[]
): Product[] {
  return products.map((product) => {
    const item = itens.find((i) => i.productId === product.id)
    if (!item) {
      return product
    }
    return { ...product, reservado: Math.max(0, product.reservado - item.quantidade) }
  })
}

/* RF0053 / RN0028 - a baixa só ocorre quando a compra é efetivada (APROVADA):
   consome a reserva e reduz o estoque. */
export function applyStockDecrease(
  products: Product[],
  itens: QuantidadePorProduto[]
): Product[] {
  return products.map((product) => {
    const item = itens.find((i) => i.productId === product.id)
    if (!item) {
      return product
    }
    return {
      ...product,
      estoque: Math.max(0, product.estoque - item.quantidade),
      reservado: Math.max(0, product.reservado - item.quantidade),
    }
  })
}

/* RF0054 - reentrada em estoque a partir da troca de um produto */
export function applyStockReturn(
  products: Product[],
  itens: QuantidadePorProduto[]
): Product[] {
  return products.map((product) => {
    const item = itens.find((i) => i.productId === product.id)
    if (!item) {
      return product
    }
    return { ...product, estoque: product.estoque + item.quantidade }
  })
}
