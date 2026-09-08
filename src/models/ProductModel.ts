import type { Product } from './types'

export function insertProduct(products: Product[], product: Product): Product[] {
  return [...products, product]
}

export function applyProductUpdate(
  products: Product[],
  id: string,
  data: Partial<Product>
): Product[] {
  return products.map((product) => (product.id === id ? { ...product, ...data } : product))
}

export function applyToggleProductActive(products: Product[], id: string): Product[] {
  return products.map((product) =>
    product.id === id ? { ...product, ativo: !product.ativo } : product
  )
}

export function applyAutoInactivation(
  products: Product[],
  precoMinimo: number
): { products: Product[]; afetados: number } {
  let afetados = 0

  const atualizados = products.map((product) => {
    if (product.ativo && product.estoque === 0 && product.preco < precoMinimo) {
      afetados += 1
      return { ...product, ativo: false }
    }
    return product
  })

  return { products: atualizados, afetados }
}

type StockMovementItem = {
  product: Product
  quantidade: number
}

function applyStockChange(
  products: Product[],
  itens: StockMovementItem[],
  direcao: 'entrada' | 'saida'
): Product[] {
  return products.map((product) => {
    const item = itens.find((i) => i.product.id === product.id)
    if (!item) {
      return product
    }

    const novoEstoque =
      direcao === 'saida'
        ? Math.max(0, product.estoque - item.quantidade)
        : product.estoque + item.quantidade

    return { ...product, estoque: novoEstoque }
  })
}

export function applyStockEntry(
  products: Product[],
  productId: string,
  quantidade: number
): Product[] {
  const product = products.find((p) => p.id === productId)
  if (!product) {
    return products
  }
  return applyStockChange(products, [{ product, quantidade }], 'entrada')
}

export function applyStockDecrease(products: Product[], itens: StockMovementItem[]): Product[] {
  return applyStockChange(products, itens, 'saida')
}

export function applyStockReturn(products: Product[], itens: StockMovementItem[]): Product[] {
  return applyStockChange(products, itens, 'entrada')
}