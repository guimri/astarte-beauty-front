import { http } from './http'
import type { Dimensoes, Product } from '../models/types'

/* Espelha o ProductResponse do backend (RF0011/RF0015). O custo não vem na
   consulta pública, e "disponivel" já desconta o reservado em carrinhos (RN0031). */
export type RemoteProduct = {
  id: string
  codigo: string
  nome: string
  marca: string
  categorias: string[]
  tipoProduto: string
  fabricante: string
  descricao: string
  volume: string
  indicacaoUso?: string
  dimensoes: Dimensoes
  grupoPrecificacaoId: string
  grupoPrecificacaoNome: string
  codigoBarras: string
  preco: number
  estoque: number
  disponivel: number
  ativo: boolean
  imagem?: string
}

export type ProductSearchFilters = {
  nome?: string
  categoria?: string
  marca?: string
  tipoProduto?: string
  indicacaoUso?: string
  precoMin?: number
  precoMax?: number
  ativo?: boolean
}

function toQueryString(filters: ProductSearchFilters): string {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== '') {
      params.append(chave, String(valor))
    }
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

/* Converte para o formato de Product usado pelas telas (ainda compartilhado
   com o protótipo mock): reservado = estoque - disponível. */
export function toProduct(remoto: RemoteProduct): Product {
  return {
    ...remoto,
    indicacaoUso: remoto.indicacaoUso ?? '',
    custo: 0,
    reservado: remoto.estoque - remoto.disponivel,
  }
}

export const productsApi = {
  buscar: (filters: ProductSearchFilters = {}) =>
    http.get<RemoteProduct[]>(`/api/produtos${toQueryString(filters)}`),

  buscarPorId: (id: string) => http.get<RemoteProduct>(`/api/produtos/${id}`),
}
