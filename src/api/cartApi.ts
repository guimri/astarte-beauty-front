import { http } from './http'
import type { Cart } from '../models/types'

/* Espelha o CartResponse do backend (RF0031/RF0032) */
export type RemoteCartItem = {
  productId: string
  nome: string
  marca: string
  imagem?: string
  precoUnitario: number
  quantidade: number
  subtotal: number
}

export type RemoteCart = {
  itens: RemoteCartItem[]
  subtotal: number
  quantidadeItens: number
  pesoTotalGramas: number
}

const base = (clienteId: string) => `/api/clientes/${clienteId}/carrinho`

export const cartApi = {
  listar: (clienteId: string) => http.get<RemoteCart>(base(clienteId)),

  adicionar: (clienteId: string, productId: string, quantidade: number) =>
    http.post<RemoteCart>(`${base(clienteId)}/itens`, { productId, quantidade }),

  alterarQuantidade: (clienteId: string, productId: string, quantidade: number) =>
    http.put<RemoteCart>(`${base(clienteId)}/itens/${productId}`, { quantidade }),

  remover: (clienteId: string, productId: string) =>
    http.delete<RemoteCart>(`${base(clienteId)}/itens/${productId}`),
}

/* Converte para o formato de Cart usado pelas telas. O item do carrinho só
   precisa de nome, marca, imagem e preço - exatamente o que o backend devolve. */
export function toCart(remoto: RemoteCart): Cart {
  return {
    itens: remoto.itens.map((item) => ({
      product: {
        id: item.productId,
        codigo: '',
        nome: item.nome,
        marca: item.marca,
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
        preco: item.precoUnitario,
        estoque: 0,
        reservado: 0,
        ativo: true,
        imagem: item.imagem,
      },
      quantidade: item.quantidade,
      adicionadoEm: '',
    })),
    removidos: [],
    expiraEm: null,
    avisoEnviado: false,
  }
}
