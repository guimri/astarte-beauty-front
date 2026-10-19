import { http } from './http'
import type { Cart, MotivoRemocao, Product } from '../models/types'

/* Espelha o CartResponse do backend (RF0031/RF0032, RN0044, RNF0042, RN0032) */
export type RemoteCartItem = {
  productId: string
  nome: string
  marca: string
  imagem?: string
  precoUnitario: number
  quantidade: number
  subtotal: number
}

export type RemoteRemovedItem = {
  productId: string
  nome: string
  quantidade: number
  motivo: string
  data: string
}

export type RemoteCart = {
  itens: RemoteCartItem[]
  subtotal: number
  quantidadeItens: number
  pesoTotalGramas: number
  expiraEm?: string // RN0044 - fim do bloqueio dos itens
  prazoBloqueioMinutos: number
  removidos: RemoteRemovedItem[] // RNF0042
  avisos: string[] // RN0032 - mudanças de disponibilidade aplicadas nesta consulta
}

const base = (clienteId: string) => `/api/clientes/${clienteId}/carrinho`

export const cartApi = {
  /* revalidar=false só acompanha a expiração do bloqueio; as mudanças de
     estoque (RN0032) são aplicadas quando o cliente abre o carrinho */
  listar: (clienteId: string, revalidar = true) =>
    http.get<RemoteCart>(revalidar ? base(clienteId) : `${base(clienteId)}?revalidar=false`),

  adicionar: (clienteId: string, productId: string, quantidade: number) =>
    http.post<RemoteCart>(`${base(clienteId)}/itens`, { productId, quantidade }),

  alterarQuantidade: (clienteId: string, productId: string, quantidade: number) =>
    http.put<RemoteCart>(`${base(clienteId)}/itens/${productId}`, { quantidade }),

  remover: (clienteId: string, productId: string) =>
    http.delete<RemoteCart>(`${base(clienteId)}/itens/${productId}`),

  /* RNF0042 - dispensa a lista de itens retirados */
  dispensarRemovidos: (clienteId: string) => http.delete<RemoteCart>(`${base(clienteId)}/removidos`),
}

/* Produto mínimo para as telas do carrinho: só nome, marca, imagem e preço são exibidos */
function produtoDoCarrinho(id: string, nome: string, marca: string, preco: number, imagem?: string): Product {
  return {
    id,
    codigo: '',
    nome,
    marca,
    categorias: [],
    tipoProduto: '',
    fabricante: '',
    descricao: '',
    volume: '',
    indicacaoUso: '',
    dimensoes: { altura: 0, largura: 0, profundidade: 0, peso: 0 },
    grupoPrecificacaoId: '',
    codigoBarras: '',
    custo: 0,
    preco,
    estoque: 0,
    reservado: 0,
    ativo: true,
    imagem,
  }
}

/* Converte para o formato de Cart usado pelas telas */
export function toCart(remoto: RemoteCart): Cart {
  return {
    itens: remoto.itens.map((item) => ({
      product: produtoDoCarrinho(item.productId, item.nome, item.marca, item.precoUnitario, item.imagem),
      quantidade: item.quantidade,
      adicionadoEm: '',
    })),
    removidos: (remoto.removidos ?? []).map((item) => ({
      product: produtoDoCarrinho(item.productId, item.nome, '', 0),
      quantidade: item.quantidade,
      motivo: item.motivo.replace(/_/g, ' ') as MotivoRemocao,
      data: item.data,
    })),
    expiraEm: remoto.expiraEm ?? null,
    avisoEnviado: false,
  }
}
