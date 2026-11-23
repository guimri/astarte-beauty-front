import { http } from './http'
import type { Dimensoes } from '../models/types'
import type { ProductSearchFilters, RemoteProduct } from './productsApi'

/* Administração do catálogo: produtos (RF0011 a RF0016, RN0011 a RN0017,
   RF0052, RN0013, RN0014), tabelas de domínio (RNF0013) e estoque (RF0051). */

export type MotivoStatus = {
  operacao: 'ATIVACAO' | 'INATIVACAO'
  categoria: string
  justificativa: string
  data: string
  automatico: boolean
}

/* espelha o ProductAdminResponse: dados do catálogo + custo, margem e motivo de status */
export type AdminProduct = {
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
  margemGrupo: number
  codigoBarras: string
  custo: number
  preco: number
  precoMinimoMargem: number
  estoque: number
  reservado: number
  disponivel: number
  ativo: boolean
  imagem?: string
  motivoStatus?: MotivoStatus
}

/* dados enviados no cadastro (RF0011) e na alteração (RF0014) */
export type ProdutoForm = {
  nome: string
  marca: string
  categorias: string[]
  tipoProduto: string
  fabricante: string
  descricao: string
  volume: string
  indicacaoUso: string
  dimensoes: Dimensoes
  grupoPrecificacaoId: string
  codigoBarras: string
  custo: number
  preco: number
}

export type GrupoPrecificacao = { id: string; nome: string; margem: number }
export type Fornecedor = { id: string; nome: string }

export type EntradaEstoque = {
  id: string
  produtoId: string
  quantidade: number
  valorCusto: number
  fornecedorId: string | null
  fornecedorNome: string | null
  dataEntrada: string
  origem: 'COMPRA' | 'TROCA'
  estoqueAtual: number
  precoAtual: number
}

export type NovaEntradaEstoque = {
  produtoId: string
  quantidade: number
  valorCusto: number
  fornecedorId: string
  dataEntrada: string
}

function query(filtros: ProductSearchFilters): string {
  const params = new URLSearchParams()
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== '' && valor !== null) {
      params.append(chave, String(valor))
    }
  })
  const texto = params.toString()
  return texto ? `?${texto}` : ''
}

/* RF0052 / RN0013 - valor de venda = custo + margem do grupo (mesma conta do backend) */
export function calcularPrecoVenda(custo: number, margem: number): number {
  return Math.round(custo * (1 + margem / 100) * 100) / 100
}

export const adminProductsApi = {
  buscar: (filtros: ProductSearchFilters & { codigo?: string } = {}) =>
    http.get<AdminProduct[]>(`/api/admin/produtos${query(filtros)}`),

  /* RF0011 - o valor de venda é calculado no backend a partir do custo e do grupo */
  cadastrar: (form: ProdutoForm) => {
    const { preco: _preco, ...dados } = form
    void _preco
    return http.post<RemoteProduct>('/api/admin/produtos', dados)
  },

  /* RF0014 + RN0014 */
  alterar: (id: string, form: ProdutoForm, autorizadoPorGerente: boolean) =>
    http.put<AdminProduct>(`/api/admin/produtos/${id}`, { ...form, autorizadoPorGerente }),

  /* RF0012 + RN0015 / RF0016 + RN0017 */
  inativar: (id: string, categoria: string, justificativa: string) =>
    http.patch<AdminProduct>(`/api/admin/produtos/${id}/inativacao`, { categoria, justificativa }),

  ativar: (id: string, categoria: string, justificativa: string) =>
    http.patch<AdminProduct>(`/api/admin/produtos/${id}/ativacao`, { categoria, justificativa }),

  /* RF0013 + RN0016 */
  inativacaoAutomatica: () =>
    http.post<{ precoMinimo: number; produtosInativados: string[] }>('/api/admin/produtos/inativacao-automatica', {}),
}

/* RNF0013 - tabelas de domínio carregadas pelo script de implantação */
export const dominioApi = {
  gruposPrecificacao: () => http.get<GrupoPrecificacao[]>('/api/admin/grupos-precificacao'),
  fornecedores: () => http.get<Fornecedor[]>('/api/admin/fornecedores'),
}

export const estoqueApi = {
  listar: (produtoId?: string) =>
    http.get<EntradaEstoque[]>(`/api/admin/estoque${produtoId ? `?produtoId=${produtoId}` : ''}`),

  /* RF0051 + RN0050 / RN0051 / RN0061 / RN0062 */
  registrar: (entrada: NovaEntradaEstoque) => http.post<EntradaEstoque>('/api/admin/estoque', entrada),
}
