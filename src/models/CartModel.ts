import type { CartItem, Product } from './types'

export function applyAddToCart(cart: CartItem[], product: Product, quantidade: number): CartItem[] {
  const existingItem = cart.find((item) => item.product.id === product.id)

  if (existingItem) {
    const novaQuantidade = Math.min(existingItem.quantidade + quantidade, product.estoque)
    return cart.map((item) =>
      item.product.id === product.id ? { ...item, quantidade: novaQuantidade } : item
    )
  }

  return [...cart, { product, quantidade: Math.min(quantidade, product.estoque) }]
}

export function applyUpdateQuantity(cart: CartItem[], productId: string, quantidade: number): CartItem[] {
  return cart.map((item) =>
    item.product.id === productId
      ? { ...item, quantidade: Math.min(quantidade, item.product.estoque) }
      : item
  )
}

export function applyRemoveFromCart(cart: CartItem[], productId: string): CartItem[] {
  return cart.filter((item) => item.product.id !== productId)
}

export function calculateCartTotal(cart: CartItem[]): number {
  return cart.reduce((soma, item) => soma + item.product.preco * item.quantidade, 0)
}
