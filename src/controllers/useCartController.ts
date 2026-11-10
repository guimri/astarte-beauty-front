/* Controller do carrinho de compra, integrado ao backend.
   RF0031, RF0032, RN0031. O carrinho fica no servidor, vinculado ao cliente
   logado; a validação de estoque disponível (RN0031) é feita na API e a
   mensagem de erro dela é exibida na tela.
   RN0044 / RN0045 - o bloqueio dos itens tem prazo, contado do último item
   incluído; a API avisa antes do fim e, ao expirar, retira os itens.
   RNF0042 - itens retirados por expiração continuam listados e bloqueiam a
   compra até serem adicionados novamente ou dispensados.
   RN0032 - mudanças de estoque desde a adição chegam como avisos. */

import { useCallback } from 'react'
import { useAppStore } from './AppStoreContext'
import type { Product } from '../models/types'
import { calculateCartTotal, countCartItems, emptyCart, minutesToExpire } from '../models/CartModel'
import { cartApi, toCart, type RemoteCart } from '../api/cartApi'
import { mensagemDoErro } from '../api/http'
import type { ActionResult } from './useSessionController'

export type CartActionResult = ActionResult & { precisaLogin?: boolean }

const sucesso = (mensagem?: string): CartActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): CartActionResult => ({ ok: false, erros })

/* RN0032 - a revalidação aplica e devolve as mudanças de estoque uma única vez.
   Se o carrinho for aberto de novo enquanto uma revalidação está em andamento
   (ex.: montagem dupla do React em desenvolvimento), a mesma resposta é
   reaproveitada, para que os avisos não fiquem com uma requisição tardia. */
let revalidacaoEmAndamento: { clienteId: string; resposta: Promise<RemoteCart> } | null = null

function revalidarUmaVez(clienteId: string): Promise<RemoteCart> {
  if (revalidacaoEmAndamento?.clienteId === clienteId) {
    return revalidacaoEmAndamento.resposta
  }
  const resposta = cartApi.listar(clienteId, true).finally(() => {
    revalidacaoEmAndamento = null
  })
  revalidacaoEmAndamento = { clienteId, resposta }
  return resposta
}

export function useCartController() {
  const { cart, setCart, loggedInCustomer, refreshProducts } = useAppStore()
  const clienteId = loggedInCustomer?.id ?? null

  async function executar(
    operacao: (clienteId: string) => Promise<RemoteCart>,
    mensagem: string
  ): Promise<CartActionResult> {
    if (!clienteId) {
      return { ok: false, erros: ['Entre na sua conta para usar o carrinho.'], precisaLogin: true }
    }

    try {
      const remoto = await operacao(clienteId)
      setCart(toCart(remoto))
      await refreshProducts() // o disponível em estoque mudou
      return sucesso(mensagem)
    } catch (erro) {
      return falha([mensagemDoErro(erro)])
    }
  }

  /* RF0031/RF0032 - adiciona já com a quantidade escolhida; RN0031 validada na API */
  function addToCart(product: Product, quantidade: number) {
    return executar(
      (id) => cartApi.adicionar(id, product.id, quantidade),
      `${quantidade} unidade(s) de ${product.nome} adicionada(s) ao carrinho.`
    )
  }

  /* RF0032 - alteração da quantidade na visualização do carrinho */
  function updateQuantity(productId: string, quantidade: number) {
    return executar((id) => cartApi.alterarQuantidade(id, productId, quantidade), 'Quantidade atualizada.')
  }

  /* RF0031 - exclusão de item */
  function removeFromCart(productId: string) {
    return executar((id) => cartApi.remover(id, productId), 'Item removido do carrinho.')
  }

  /* RNF0042 - adiciona novamente um item retirado do carrinho */
  function readicionarItem(productId: string, nome: string, quantidade: number) {
    return executar(
      (id) => cartApi.adicionar(id, productId, quantidade),
      `${quantidade} unidade(s) de ${nome} adicionada(s) novamente ao carrinho.`
    )
  }

  /* RNF0042 - dispensa a lista de itens retirados */
  function dispensarRemovidos() {
    return executar((id) => cartApi.dispensarRemovidos(id), 'Lista de itens retirados dispensada.')
  }

  /* carrega o carrinho do cliente logado (ou esvazia a visão local no logout).
     Devolve os avisos de mudança de estoque aplicados nesta consulta (RN0032). */
  const loadCart = useCallback(async (revalidar = true): Promise<string[]> => {
    if (!clienteId) {
      setCart(emptyCart())
      return []
    }
    try {
      const remoto = await (revalidar ? revalidarUmaVez(clienteId) : cartApi.listar(clienteId, false))
      setCart(toCart(remoto))
      return remoto.avisos ?? []
    } catch {
      setCart(emptyCart())
      return []
    }
  }, [clienteId, setCart])

  return {
    cart,
    itens: cart.itens,
    total: calculateCartTotal(cart),
    quantidadeItens: countCartItems(cart),
    removidos: cart.removidos,
    minutosParaExpirar: minutesToExpire(cart),
    /* RNF0042 - a compra fica bloqueada enquanto houver itens retirados por expiração */
    compraBloqueada: cart.removidos.some((item) => item.motivo === 'EXPIRADO'),
    addToCart,
    readicionarItem,
    dispensarRemovidos,
    updateQuantity,
    removeFromCart,
    loadCart,
  }
}
