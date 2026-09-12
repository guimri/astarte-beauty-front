/* RNF0044 (Recomendação personalizada) - item 1 e item 3.
   Motor de recomendação mockado: combina histórico de compras, preferências
   declaradas pelo cliente, volume de vendas da loja e o feedback dado pelo
   usuário, simulando o aprendizado contínuo descrito no DRS. */

import type { Order, Product } from './types'
import { getAvailableStock } from './ProductModel'

/* Peso acumulado por categoria a partir do feedback do usuário (+1 / -1) */
export type FeedbackWeights = Record<string, number>

export type RecommendationProfile = {
  afinidadeCategoria: Record<string, number>
  marcasFrequentes: string[]
  ticketMedio: number
  totalCompras: number
}

const STATUS_CONSIDERADOS = ['APROVADA', 'EM TRANSPORTE', 'ENTREGUE', 'TROCADO']

/* item 1 - perfil construído a partir do histórico de compras do cliente */
export function buildProfile(customerId: string, orders: Order[]): RecommendationProfile {
  const historico = orders.filter(
    (order) => order.customerId === customerId && STATUS_CONSIDERADOS.includes(order.status)
  )

  const afinidadeCategoria: Record<string, number> = {}
  const marcas: Record<string, number> = {}

  historico.forEach((order) =>
    order.itens.forEach((item) => {
      item.categorias.forEach((categoria) => {
        afinidadeCategoria[categoria] = (afinidadeCategoria[categoria] ?? 0) + item.quantidade
      })
      marcas[item.marca] = (marcas[item.marca] ?? 0) + item.quantidade
    })
  )

  const valorTotal = historico.reduce((soma, order) => soma + order.total, 0)

  return {
    afinidadeCategoria,
    marcasFrequentes: Object.entries(marcas)
      .sort((a, b) => b[1] - a[1])
      .map(([marca]) => marca),
    ticketMedio: historico.length > 0 ? valorTotal / historico.length : 0,
    totalCompras: historico.length,
  }
}

/* item 3 - volume de vendas da loja alimenta o modelo */
export function buildSalesPopularity(orders: Order[]): Record<string, number> {
  const popularidade: Record<string, number> = {}

  orders
    .filter((order) => STATUS_CONSIDERADOS.includes(order.status))
    .forEach((order) =>
      order.itens.forEach((item) => {
        popularidade[item.productId] = (popularidade[item.productId] ?? 0) + item.quantidade
      })
    )

  return popularidade
}

export type ScoredProduct = {
  product: Product
  score: number
  motivo: string
}

export function scoreProducts(
  products: Product[],
  perfil: RecommendationProfile,
  popularidade: Record<string, number>,
  feedback: FeedbackWeights,
  preferencias: string[],
  categoriasFoco?: string[]
): ScoredProduct[] {
  const disponiveis = products.filter(
    (product) => product.ativo && getAvailableStock(product) > 0
  )

  return disponiveis
    .map((product) => {
      let score = 0
      const motivos: string[] = []

      const afinidade = product.categorias.reduce(
        (soma, categoria) => soma + (perfil.afinidadeCategoria[categoria] ?? 0),
        0
      )
      if (afinidade > 0) {
        score += afinidade * 3
        motivos.push('combina com o seu histórico de compras')
      }

      if (perfil.marcasFrequentes.slice(0, 2).includes(product.marca)) {
        score += 4
        motivos.push(`é da ${product.marca}, marca que você costuma escolher`)
      }

      const preferenciaCasada = preferencias.some(
        (preferencia) =>
          product.categorias.includes(preferencia) ||
          product.indicacaoUso === preferencia ||
          product.tipoProduto === preferencia
      )
      if (preferenciaCasada) {
        score += 6
        motivos.push('atende às preferências que você indicou')
      }

      const pesoFeedback = product.categorias.reduce(
        (soma, categoria) => soma + (feedback[categoria] ?? 0),
        0
      )
      score += pesoFeedback * 5
      if (pesoFeedback > 0) {
        motivos.push('teve boa avaliação nas suas respostas anteriores')
      }

      score += (popularidade[product.id] ?? 0) * 1.5

      if (categoriasFoco && categoriasFoco.length > 0) {
        const noFoco = product.categorias.some((categoria) => categoriasFoco.includes(categoria))
        if (!noFoco) {
          score -= 50
        } else {
          score += 10
        }
      }

      if (perfil.ticketMedio > 0 && product.preco <= perfil.ticketMedio) {
        score += 1.5
      }

      return {
        product,
        score,
        motivo: motivos.length > 0 ? motivos[0] : 'é um dos destaques da casa',
      }
    })
    .filter((item) => item.score > -20)
    .sort((a, b) => b.score - a.score)
}

export function getRecommendations(
  products: Product[],
  perfil: RecommendationProfile,
  popularidade: Record<string, number>,
  feedback: FeedbackWeights,
  preferencias: string[],
  limite = 4,
  categoriasFoco?: string[]
): ScoredProduct[] {
  return scoreProducts(products, perfil, popularidade, feedback, preferencias, categoriasFoco).slice(
    0,
    limite
  )
}

/* item 3 - o feedback do usuário ajusta continuamente os pesos do modelo */
export function applyFeedback(
  feedback: FeedbackWeights,
  categorias: string[],
  positivo: boolean
): FeedbackWeights {
  const atualizado = { ...feedback }

  categorias.forEach((categoria) => {
    atualizado[categoria] = (atualizado[categoria] ?? 0) + (positivo ? 1 : -1)
  })

  return atualizado
}
