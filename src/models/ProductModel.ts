/* Regras de cadastro e consulta de produtos:
   RF0011 a RF0016, RN0011, RN0012, RN0015, RN0016, RN0017, RNF0021. */

import type { Product, MotivoStatus, Dimensoes } from './types'
import { CATEGORIA_INATIVACAO_AUTOMATICA, CATEGORIAS, GRUPOS_PRECIFICACAO } from './DomainData'
import { calculateSalePrice } from './PricingModel'

/* RNF0021 - todo produto recebe um código único */
export function generateProductCode(products: Product[]): string {
  const maior = products.reduce((max, product) => {
    const numero = Number(product.codigo.replace(/\D/g, ''))
    return Number.isNaN(numero) ? max : Math.max(max, numero)
  }, 0)

  return `PRD-${String(maior + 1).padStart(4, '0')}`
}

export function emptyDimensoes(): Dimensoes {
  return { altura: 0, largura: 0, profundidade: 0, peso: 0 }
}

export function createEmptyProduct(products: Product[]): Product {
  return {
    id: crypto.randomUUID(),
    codigo: generateProductCode(products),
    nome: '',
    marca: '',
    categorias: [],
    tipoProduto: '',
    fabricante: '',
    descricao: '',
    volume: '',
    indicacaoUso: '',
    dimensoes: emptyDimensoes(),
    grupoPrecificacaoId: GRUPOS_PRECIFICACAO[0].id,
    codigoBarras: '',
    custo: 0,
    preco: 0,
    estoque: 0,
    reservado: 0,
    ativo: true,
  }
}

/* RN0011 - dados obrigatórios do cadastro de produto */
export function validateProduct(product: Product): string[] {
  const erros: string[] = []

  if (!product.nome.trim()) erros.push('Nome')
  if (!product.marca.trim()) erros.push('Marca')
  if (product.categorias.length === 0) erros.push('Categoria (ao menos uma)')
  if (!product.tipoProduto.trim()) erros.push('Tipo de produto')
  if (!product.fabricante.trim()) erros.push('Fabricante')
  if (!product.descricao.trim()) erros.push('Descrição')
  if (!product.volume.trim()) erros.push('Volume')
  if (!product.grupoPrecificacaoId) erros.push('Grupo de precificação')
  if (!product.codigoBarras.trim()) erros.push('Código de barras')
  if (product.dimensoes.altura <= 0) erros.push('Altura')
  if (product.dimensoes.largura <= 0) erros.push('Largura')
  if (product.dimensoes.profundidade <= 0) erros.push('Profundidade')
  if (product.dimensoes.peso <= 0) erros.push('Peso')

  return erros
}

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

/* RN0015 / RN0017 - ativação e inativação exigem categoria e justificativa */
export function applyProductStatusChange(
  products: Product[],
  id: string,
  ativo: boolean,
  categoria: string,
  justificativa: string,
  automatico = false
): Product[] {
  const motivoStatus: MotivoStatus = {
    operacao: ativo ? 'ATIVACAO' : 'INATIVACAO',
    categoria,
    justificativa,
    data: new Date().toISOString(),
    automatico,
  }

  return products.map((product) =>
    product.id === id ? { ...product, ativo, motivoStatus } : product
  )
}

/* RF0013 / RN0016 - inativa automaticamente produtos sem estoque, sem vendas e
   com valor inferior ao parâmetro do sistema, categorizando como FORA DE MERCADO. */
export function applyAutoInactivation(
  products: Product[],
  precoMinimo: number,
  produtosComVenda: string[]
): { products: Product[]; afetados: Product[] } {
  const afetados: Product[] = []

  const atualizados = products.map((product) => {
    const semEstoque = product.estoque === 0
    const semVenda = !produtosComVenda.includes(product.id)
    const abaixoDoParametro = product.preco < precoMinimo

    if (product.ativo && semEstoque && semVenda && abaixoDoParametro) {
      const atualizado: Product = {
        ...product,
        ativo: false,
        motivoStatus: {
          operacao: 'INATIVACAO',
          categoria: CATEGORIA_INATIVACAO_AUTOMATICA,
          justificativa: `Inativado automaticamente: sem estoque, sem vendas e preço abaixo de R$ ${precoMinimo.toFixed(
            2
          )}.`,
          data: new Date().toISOString(),
          automatico: true,
        },
      }
      afetados.push(atualizado)
      return atualizado
    }

    return product
  })

  return { products: atualizados, afetados }
}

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

export function recalculateProductPrice(product: Product): Product {
  return { ...product, preco: calculateSalePrice(product.custo, product.grupoPrecificacaoId) }
}
