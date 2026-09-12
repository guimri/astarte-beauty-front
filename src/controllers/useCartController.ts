/* Controller do carrinho de compra.
   RF0031, RF0032, RN0031, RN0032, RN0044, RN0045, RNF0042. */

import { useAppStore } from './AppStoreContext'
import type { Product } from '../models/types'
import {
  applyAddToCart,
  applyExpiration,
  applyRemoveFromCart,
  applyUpdateQuantity,
  calculateCartTotal,
  cartTotalWeight,
  clearRemoved,
  countCartItems,
  isCartExpired,
  markWarningSent,
  minutesToExpire,
  shouldWarnExpiration,
  syncCartWithStock,
  type CartOperationResult,
} from '../models/CartModel'
import { applyReleaseReserve, applyReserve } from '../models/StockModel'
import type { ActionResult } from './useSessionController'

const sucesso = (mensagem?: string): ActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): ActionResult => ({ ok: false, erros })

export function useCartController() {
  const store = useAppStore()
  const { cart, setCart, products, setProducts, systemParams, loggedInCustomer, notify, log } = store

  function aplicarResultado(resultado: CartOperationResult, productId: string): ActionResult {
    if (resultado.erro) {
      return falha([resultado.erro])
    }

    setCart(resultado.cart)

    if (resultado.reservaDelta !== 0) {
      /* RN0044 - o item adicionado fica temporariamente bloqueado em estoque */
      setProducts((prev) => applyReserve(prev, productId, resultado.reservaDelta))
    }

    return sucesso(resultado.mensagem)
  }

  function addToCart(product: Product, quantidade: number): ActionResult {
    const atual = products.find((item) => item.id === product.id) ?? product
    const resultado = applyAddToCart(
      cart,
      atual,
      quantidade,
      systemParams.prazoBloqueioCarrinhoMinutos
    )
    return aplicarResultado(resultado, product.id)
  }

  function updateQuantity(productId: string, quantidade: number): ActionResult {
    const atual = products.find((item) => item.id === productId)
    if (!atual) {
      return falha(['Produto não encontrado.'])
    }

    const resultado = applyUpdateQuantity(
      cart,
      productId,
      quantidade,
      atual,
      systemParams.prazoBloqueioCarrinhoMinutos
    )
    return aplicarResultado(resultado, productId)
  }

  function removeFromCart(productId: string): ActionResult {
    return aplicarResultado(applyRemoveFromCart(cart, productId), productId)
  }

  /* RNF0042 - os itens retirados podem ser adicionados novamente ao carrinho */
  function restoreRemovedItem(productId: string, quantidade: number): ActionResult {
    const atual = products.find((item) => item.id === productId)
    if (!atual) {
      return falha(['Produto não está mais disponível.'])
    }

    const resultado = applyAddToCart(
      { ...cart, removidos: cart.removidos.filter((item) => item.product.id !== productId) },
      atual,
      quantidade,
      systemParams.prazoBloqueioCarrinhoMinutos
    )

    return aplicarResultado(resultado, productId)
  }

  function dismissRemoved(): void {
    setCart(clearRemoved(cart))
  }

  /* RN0044 / RN0045 - expiração do bloqueio: itens saem do carrinho e o estoque
     volta a ficar disponível para outros clientes. */
  function expireCart(): void {
    const resultado = applyExpiration(cart)

    if (resultado.reservaDelta === 0) {
      return
    }

    const liberacoes = cart.itens.map((item) => ({
      productId: item.product.id,
      quantidade: item.quantidade,
    }))

    setCart(resultado.cart)
    setProducts((prev) => applyReleaseReserve(prev, liberacoes))

    if (loggedInCustomer) {
      notify(
        loggedInCustomer.id,
        'Reserva do carrinho expirada',
        'O prazo de bloqueio dos itens do seu carrinho expirou. Eles foram desbloqueados e estão listados como removidos para você adicionar novamente.'
      )
    }

    log('Carrinho', 'ALTERACAO', 'Expiração do bloqueio de itens do carrinho', liberacoes)
  }

  function warnExpiration(): void {
    setCart((prev) => markWarningSent(prev))

    if (loggedInCustomer) {
      notify(
        loggedInCustomer.id,
        'Seu carrinho expira em breve',
        `Os itens reservados no seu carrinho serão liberados em ${systemParams.avisoAntesExpiracaoMinutos} minuto(s). Finalize a compra para garanti-los.`
      )
    }
  }

  /* RN0032 - sincroniza o carrinho com o estoque antes da finalização */
  function syncWithStock(): string[] {
    const resultado = syncCartWithStock(cart, products)

    if (!resultado.alterou) {
      return []
    }

    setCart(resultado.cart)
    setProducts((prev) => applyReleaseReserve(prev, resultado.liberacoes))

    if (loggedInCustomer) {
      resultado.avisos.forEach((aviso) =>
        notify(loggedInCustomer.id, 'Disponibilidade alterada', aviso)
      )
    }

    return resultado.avisos
  }

  return {
    cart,
    itens: cart.itens,
    removidos: cart.removidos,
    total: calculateCartTotal(cart),
    quantidadeItens: countCartItems(cart),
    pesoTotal: cartTotalWeight(cart),
    minutosParaExpirar: minutesToExpire(cart),
    expirado: isCartExpired(cart),
    precisaAvisar: shouldWarnExpiration(cart, systemParams.avisoAntesExpiracaoMinutos),
    addToCart,
    updateQuantity,
    removeFromCart,
    restoreRemovedItem,
    dismissRemoved,
    expireCart,
    warnExpiration,
    syncWithStock,
  }
}
