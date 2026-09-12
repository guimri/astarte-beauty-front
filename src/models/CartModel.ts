/* Carrinho de compra: RF0031, RF0032, RN0031, RN0032, RN0044, RN0045, RNF0042. */

import type { Cart, CartItem, Product, RemovedCartItem } from './types'
import { getAvailableStock } from './ProductModel'

export function emptyCart(): Cart {
  return { itens: [], removidos: [], expiraEm: null, avisoEnviado: false }
}

function expiracao(prazoMinutos: number): string {
  return new Date(Date.now() + prazoMinutos * 60 * 1000).toISOString()
}

export type CartOperationResult = {
  cart: Cart
  reservaDelta: number
  mensagem?: string
  erro?: string
}

/* RN0031 - não é permitido adicionar item indisponível nem acima do estoque */
export function applyAddToCart(
  cart: Cart,
  product: Product,
  quantidade: number,
  prazoMinutos: number
): CartOperationResult {
  const noCarrinho = cart.itens.find((item) => item.product.id === product.id)?.quantidade ?? 0
  const disponivel = getAvailableStock(product)

  if (quantidade <= 0) {
    return { cart, reservaDelta: 0, erro: 'Informe uma quantidade maior que zero.' }
  }

  if (disponivel <= 0) {
    return { cart, reservaDelta: 0, erro: 'Produto sem estoque disponível no momento.' }
  }

  if (quantidade > disponivel) {
    return {
      cart,
      reservaDelta: 0,
      erro: `Apenas ${disponivel} unidade(s) disponível(is) em estoque.`,
    }
  }

  const agora = new Date().toISOString()

  const itens = noCarrinho
    ? cart.itens.map((item) =>
        item.product.id === product.id
          ? {
              ...item,
              product,
              quantidade: item.quantidade + quantidade,
              adicionadoEm: agora,
            }
          : item
      )
    : [...cart.itens, { product, quantidade, adicionadoEm: agora }]

  return {
    /* RN0044 - o prazo de bloqueio é relativo ao último item incluído no carrinho */
    cart: {
      ...cart,
      itens,
      expiraEm: expiracao(prazoMinutos),
      avisoEnviado: false,
      removidos: cart.removidos.filter((removido) => removido.product.id !== product.id),
    },
    reservaDelta: quantidade,
    mensagem: `${product.nome} adicionado ao carrinho.`,
  }
}

export function applyRemoveFromCart(cart: Cart, productId: string): CartOperationResult {
  const item = cart.itens.find((i) => i.product.id === productId)

  if (!item) {
    return { cart, reservaDelta: 0 }
  }

  return {
    cart: { ...cart, itens: cart.itens.filter((i) => i.product.id !== productId) },
    reservaDelta: -item.quantidade,
  }
}

/* RF0032 - edição da quantidade de um item já adicionado */
export function applyUpdateQuantity(
  cart: Cart,
  productId: string,
  quantidade: number,
  product: Product,
  prazoMinutos: number
): CartOperationResult {
  const item = cart.itens.find((i) => i.product.id === productId)

  if (!item) {
    return { cart, reservaDelta: 0 }
  }

  if (quantidade <= 0) {
    return applyRemoveFromCart(cart, productId)
  }

  /* o próprio item já está reservado, então ele conta como disponível para si */
  const disponivel = getAvailableStock(product) + item.quantidade

  if (quantidade > disponivel) {
    return {
      cart,
      reservaDelta: 0,
      erro: `Apenas ${disponivel} unidade(s) disponível(is) em estoque.`,
    }
  }

  return {
    cart: {
      ...cart,
      itens: cart.itens.map((i) => (i.product.id === productId ? { ...i, quantidade } : i)),
      expiraEm: expiracao(prazoMinutos),
      avisoEnviado: false,
    },
    reservaDelta: quantidade - item.quantidade,
  }
}

export function calculateCartTotal(cart: Cart): number {
  return Number(
    cart.itens.reduce((soma, item) => soma + item.product.preco * item.quantidade, 0).toFixed(2)
  )
}

export function countCartItems(cart: Cart): number {
  return cart.itens.reduce((soma, item) => soma + item.quantidade, 0)
}

export function cartTotalWeight(cart: Cart): number {
  return cart.itens.reduce((soma, item) => soma + item.product.dimensoes.peso * item.quantidade, 0)
}

export function isCartExpired(cart: Cart, agora = Date.now()): boolean {
  return cart.itens.length > 0 && cart.expiraEm != null && new Date(cart.expiraEm).getTime() <= agora
}

export function minutesToExpire(cart: Cart, agora = Date.now()): number | null {
  if (cart.itens.length === 0 || !cart.expiraEm) {
    return null
  }
  return Math.max(0, Math.ceil((new Date(cart.expiraEm).getTime() - agora) / 60000))
}

/* RN0044 - o usuário é notificado alguns minutos antes de o bloqueio expirar */
export function shouldWarnExpiration(
  cart: Cart,
  minutosDeAviso: number,
  agora = Date.now()
): boolean {
  const restante = minutesToExpire(cart, agora)
  return restante != null && !cart.avisoEnviado && restante > 0 && restante <= minutosDeAviso
}

export function markWarningSent(cart: Cart): Cart {
  return { ...cart, avisoEnviado: true }
}

/* RN0044 / RN0045 / RNF0042 - ao expirar, todos os itens saem do carrinho,
   são desbloqueados e permanecem listados como removidos. */
export function applyExpiration(cart: Cart): CartOperationResult {
  if (cart.itens.length === 0) {
    return { cart, reservaDelta: 0 }
  }

  const removidos: RemovedCartItem[] = cart.itens.map((item) => ({
    product: item.product,
    quantidade: item.quantidade,
    motivo: 'EXPIRADO',
    data: new Date().toISOString(),
  }))

  return {
    cart: {
      itens: [],
      removidos: [...cart.removidos, ...removidos],
      expiraEm: null,
      avisoEnviado: false,
    },
    reservaDelta: -cart.itens.reduce((soma, item) => soma + item.quantidade, 0),
    mensagem: 'O tempo de reserva do carrinho expirou e os itens foram desbloqueados.',
  }
}

export function clearRemoved(cart: Cart): Cart {
  return { ...cart, removidos: [] }
}

/* RN0032 - o estoque mudou entre a adição ao carrinho e a finalização:
   ajusta quantidades, remove indisponíveis e devolve os avisos ao usuário. */
export type StockSyncResult = {
  cart: Cart
  avisos: string[]
  liberacoes: { productId: string; quantidade: number }[]
  alterou: boolean
}

export function syncCartWithStock(cart: Cart, products: Product[]): StockSyncResult {
  const avisos: string[] = []
  const liberacoes: { productId: string; quantidade: number }[] = []
  const itens: CartItem[] = []
  const removidos: RemovedCartItem[] = [...cart.removidos]
  const agora = new Date().toISOString()

  cart.itens.forEach((item) => {
    const atual = products.find((product) => product.id === item.product.id)

    if (!atual || !atual.ativo) {
      avisos.push(`${item.product.nome} não está mais disponível e foi removido do carrinho.`)
      removidos.push({
        product: item.product,
        quantidade: item.quantidade,
        motivo: 'SEM ESTOQUE',
        data: agora,
      })
      liberacoes.push({ productId: item.product.id, quantidade: item.quantidade })
      return
    }

    const disponivel = atual.estoque - (atual.reservado - item.quantidade)

    if (disponivel <= 0) {
      avisos.push(`${atual.nome} ficou indisponível e foi removido do carrinho.`)
      removidos.push({ product: atual, quantidade: item.quantidade, motivo: 'SEM ESTOQUE', data: agora })
      liberacoes.push({ productId: atual.id, quantidade: item.quantidade })
      return
    }

    if (disponivel < item.quantidade) {
      avisos.push(
        `A quantidade de ${atual.nome} foi ajustada de ${item.quantidade} para ${disponivel} por mudança no estoque.`
      )
      removidos.push({
        product: atual,
        quantidade: item.quantidade - disponivel,
        motivo: 'ESTOQUE REDUZIDO',
        data: agora,
      })
      liberacoes.push({ productId: atual.id, quantidade: item.quantidade - disponivel })
      itens.push({ ...item, product: atual, quantidade: disponivel })
      return
    }

    itens.push({ ...item, product: atual })
  })

  return {
    cart: { ...cart, itens, removidos },
    avisos,
    liberacoes,
    alterou: avisos.length > 0,
  }
}
