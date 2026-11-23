/* Consulta do catálogo (RF0015) e estoque disponível (RN0031/RN0044). O
   cadastro e a manutenção de produtos ficam no backend (RF0011 a RF0016). */

import type { Product } from './types'
import { CATEGORIAS } from './DomainData'

/* Estoque efetivamente disponível: o reservado está bloqueado em carrinhos (RN0044) */
export function getAvailableStock(product: Product): number {
  return Math.max(0, product.estoque - product.reservado)
}

/* RF0015 - consulta por filtro combinado ou isolado */
export type ProductFilter = {
  texto?: string
  categorias?: string[]
  marcas?: string[]
  tiposProduto?: string[]
  indicacaoUso?: string
  precoMinimo?: number | null
  precoMaximo?: number | null
  somenteAtivos?: boolean
}

export function filterProducts(products: Product[], filtro: ProductFilter): Product[] {
  return products.filter((product) => {
    if (filtro.somenteAtivos && !product.ativo) {
      return false
    }

    if (filtro.texto && filtro.texto.trim()) {
      const alvo = `${product.nome} ${product.marca} ${product.codigo} ${product.tipoProduto} ${product.fabricante} ${product.categorias.join(' ')}`.toLowerCase()
      if (!alvo.includes(filtro.texto.trim().toLowerCase())) {
        return false
      }
    }

    if (filtro.categorias && filtro.categorias.length > 0) {
      const temCategoria = product.categorias.some((categoria) =>
        filtro.categorias!.includes(categoria)
      )
      if (!temCategoria) {
        return false
      }
    }

    if (filtro.marcas && filtro.marcas.length > 0 && !filtro.marcas.includes(product.marca)) {
      return false
    }

    if (
      filtro.tiposProduto &&
      filtro.tiposProduto.length > 0 &&
      !filtro.tiposProduto.includes(product.tipoProduto)
    ) {
      return false
    }

    if (filtro.indicacaoUso && product.indicacaoUso !== filtro.indicacaoUso) {
      return false
    }

    if (filtro.precoMinimo != null && product.preco < filtro.precoMinimo) {
      return false
    }

    if (filtro.precoMaximo != null && product.preco > filtro.precoMaximo) {
      return false
    }

    return true
  })
}

export function getMarcasCadastradas(products: Product[]): string[] {
  return Array.from(new Set(products.map((product) => product.marca))).sort()
}

export function getTiposCadastrados(products: Product[]): string[] {
  return Array.from(new Set(products.map((product) => product.tipoProduto))).sort()
}

export function getIndicacoesCadastradas(products: Product[]): string[] {
  return Array.from(
    new Set(products.map((product) => product.indicacaoUso).filter((item) => item.trim() !== ''))
  ).sort()
}

export function getCategoriasCadastradas(products: Product[]): string[] {
  const usadas = new Set<string>()
  products.forEach((product) => product.categorias.forEach((categoria) => usadas.add(categoria)))
  return CATEGORIAS.filter((categoria) => usadas.has(categoria))
}
