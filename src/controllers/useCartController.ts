/* Controller do carrinho de compra, integrado ao backend.
   RF0031, RF0032, RN0031. O carrinho fica no servidor, vinculado ao cliente
   logado; a validação de estoque disponível (RN0031) é feita na API e a
   mensagem de erro dela é exibida na tela.
   O bloqueio com prazo e a expiração dos itens (RN0032, RN0044, RN0045,
   RNF0042) ficam para a próxima fase. */

import { useCallback } from 'react'
import { useAppStore } from './AppStoreContext'
import type { Product } from '../models/types'
import { calculateCartTotal, countCartItems, emptyCart } from '../models/CartModel'
import { cartApi, toCart, type RemoteCart } from '../api/cartApi'
import { mensagemDoErro } from '../api/http'
import type { ActionResult } from './useSessionController'

export type CartActionResult = ActionResult & { precisaLogin?: boolean }

const sucesso = (mensagem?: string): CartActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): CartActionResult => ({ ok: false, erros })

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

  /* carrega o carrinho do cliente logado (ou esvazia a visão local no logout) */
  const loadCart = useCallback(async () => {
    if (!clienteId) {
      setCart(emptyCart())
      return
    }
    try {
      setCart(toCart(await cartApi.listar(clienteId)))
    } catch {
      setCart(emptyCart())
    }
  }, [clienteId, setCart])

  return {
    cart,
    itens: cart.itens,
    total: calculateCartTotal(cart),
    quantidadeItens: countCartItems(cart),
    addToCart,
    updateQuantity,
    removeFromCart,
    loadCart,
  }
}
