/* Controle de estoque: RF0051, RF0053, RF0054, RN0050, RN0051, RN0061, RN0062, RNF0064. */

import type { Product, StockEntry } from './types'
import { calculateSalePrice, resolveHighestCost } from './PricingModel'

export type StockEntryInput = {
  productId: string
  quantidade: number
  valorCusto: number
  fornecedorId: string
  dataEntrada: string
}

/* RN0050 / RN0061 / RN0062 / RNF0064 - validação da entrada em estoque */
export function validateStockEntry(entrada: StockEntryInput): string[] {
  const erros: string[] = []

  if (!entrada.productId) {
    erros.push('Selecione o produto.')
  }
  if (!entrada.quantidade || entrada.quantidade <= 0) {
    erros.push('A quantidade deve ser maior que zero.')
  }
  if (!entrada.valorCusto || entrada.valorCusto <= 0) {
    erros.push('Informe o valor de custo do item.')
  }
  if (!entrada.fornecedorId) {
    erros.push('Selecione o fornecedor.')
  }
  if (!entrada.dataEntrada) {
    erros.push('Informe a data de entrada.')
  }

  return erros
}

export function createStockEntry(
  entrada: StockEntryInput,
  origem: 'COMPRA' | 'TROCA' = 'COMPRA'
): StockEntry {
  return {
    id: crypto.randomUUID(),
    productId: entrada.productId,
    quantidade: entrada.quantidade,
    valorCusto: entrada.valorCusto,
    fornecedorId: entrada.fornecedorId,
    dataEntrada: entrada.dataEntrada,
    origem,
  }
}

/* RF0051 + RN0051 - a entrada soma ao estoque e o valor de venda é recalculado
   com base no maior custo registrado para o produto. */
export function applyStockEntry(products: Product[], entrada: StockEntry): Product[] {
  return products.map((product) => {
    if (product.id !== entrada.productId) {
      return product
    }

    const custo = resolveHighestCost(product.custo, entrada.valorCusto)

    return {
      ...product,
      estoque: product.estoque + entrada.quantidade,
      custo,
      preco: calculateSalePrice(custo, product.grupoPrecificacaoId),
    }
  })
}

export type QuantidadePorProduto = { productId: string; quantidade: number }

/* RN0044 - reserva (bloqueio) de itens colocados no carrinho */
export function applyReserve(
  products: Product[],
  productId: string,
  quantidade: number
): Product[] {
  return products.map((product) =>
    product.id === productId
      ? { ...product, reservado: Math.max(0, product.reservado + quantidade) }
      : product
  )
}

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
