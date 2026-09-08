import { createContext, useState, useContext } from 'react'
import type { ReactNode } from 'react'
import type { Customer, CartItem, Product, Address, CreditCard, Cupom, Order, OrderStatus } from '../models/types'
import { products as seedProducts } from '../models/ProductsData'
import {
  findCustomerByCredentials,
  insertCustomer,
  applyCustomerUpdate,
  applyAddressToCustomers,
  applyAddressToLoggedInCustomer,
  applyCardToCustomers,
  applyCardToLoggedInCustomer,
  markCupomAsUsed,
  markCupomAsUsedForLoggedInCustomer,
  addTestCupom as addTestCupomModel,
  addTestCupomToCustomer,
} from '../models/CustomerModel'
import { applyAddToCart, applyUpdateQuantity, applyRemoveFromCart } from '../models/CartModel'
import {
  createOrder as createOrderModel,
  insertOrder,
  applyCancelOrder,
  applyConfirmReceipt,
  applyRequestExchange,
  applyShipExchangeItem,
  applyAdminStatusChange,
} from '../models/OrderModel'
import {
  insertProduct,
  applyProductUpdate,
  applyToggleProductActive,
  applyAutoInactivation,
  applyStockEntry,
  applyStockDecrease,
  applyStockReturn,
} from '../models/ProductModel'

type AppContextType = {
  customers: Customer[]
  addCustomer: (customer: Customer) => void
  updateCustomer: (id: string, data: Partial<Customer>) => void
  addAddress: (customerId: string, address: Address) => void
  addCard: (customerId: string, card: CreditCard) => void
  confirmPayment: (customerId: string, cupomId: string[]) => void
  addTestCupom: (customerId: string, cupom: Cupom) => void
  cart: CartItem[]
  addToCart: (product: Product, quantidade: number) => void
  updateCartQuantity: (productId: string, quantidade: number) => void
  removeFromCart: (productId: string) => void
  loggedInCustomer?: Customer | null
  login: (email: string, senha: string) => boolean
  logout: () => void
  orders: Order[]
  placeOrder: (
    customerId: string,
    itens: CartItem[],
    enderecoEntrega: Address,
    total: number,
    cupomUtilizado: string[]
  ) => void
  cancelOrder: (orderId: string) => void
  confirmOrderReceipt: (orderId: string) => void
  requestOrderExchange: (orderId: string) => void
  shipExchangeItem: (orderId: string) => void
  updateOrderStatusByAdmin: (orderId: string, novoStatus: OrderStatus) => void
  products: Product[]
  addProduct: (product: Product) => void
  updateProduct: (id: string, data: Partial<Product>) => void
  toggleProductActive: (id: string) => void
  runAutoInactivation: (precoMinimo: number) => number
  addStockEntry: (productId: string, quantidade: number) => void
  completeExchange: (orderId: string, retornaEstoque: boolean) => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loggedInCustomer, setLoggedInCustomer] = useState<Customer | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [products, setProducts] = useState<Product[]>(seedProducts)

  function addCustomer(customer: Customer) {
    setCustomers((prevCustomers) => insertCustomer(prevCustomers, customer))
  }

  function updateCustomer(id: string, data: Partial<Customer>) {
    setCustomers((prevCustomers) => applyCustomerUpdate(prevCustomers, id, data))
  }

  function login(email: string, senha: string) {
    const found = findCustomerByCredentials(customers, email, senha)

    if (!found) {
      return false
    }

    setLoggedInCustomer(found)
    return true
  }

  function addAddress(customerId: string, address: Address) {
    setCustomers((prevCustomers) => applyAddressToCustomers(prevCustomers, customerId, address))
    setLoggedInCustomer((prevCustomer) =>
      applyAddressToLoggedInCustomer(prevCustomer, customerId, address)
    )
  }

  function addCard(customerId: string, card: CreditCard) {
    setCustomers((prevCustomers) => applyCardToCustomers(prevCustomers, customerId, card))
    setLoggedInCustomer((prevCustomer) =>
      applyCardToLoggedInCustomer(prevCustomer, customerId, card)
    )
  }

  function confirmPayment(customerId: string, cupomIds: string[]) {
    setCustomers((prevCustomers) => markCupomAsUsed(prevCustomers, customerId, cupomIds))
    setLoggedInCustomer((prevCustomer) =>
      markCupomAsUsedForLoggedInCustomer(prevCustomer, customerId, cupomIds)
    )
  }

  //temporario, vou mudar quando implementar o back
  function addTestCupom(customerId: string, cupom: Cupom) {
    setCustomers((prevCustomers) => addTestCupomToCustomer(prevCustomers, customerId, cupom))
    setLoggedInCustomer((prevCustomer) =>
      addTestCupomModel(prevCustomer, customerId, cupom)
    )
  }

  function logout() {
    setLoggedInCustomer(null)
  }

  function addToCart(product: Product, quantidade: number) {
    setCart((prevCart) => applyAddToCart(prevCart, product, quantidade))
  }

  function updateCartQuantity(productId: string, quantidade: number) {
    setCart((prevCart) => applyUpdateQuantity(prevCart, productId, quantidade))
  }

  function removeFromCart(productId: string) {
    setCart((prevCart) => applyRemoveFromCart(prevCart, productId))
  }

  function placeOrder(
    customerId: string,
    itens: CartItem[],
    enderecoEntrega: Address,
    total: number,
    cuponsUtilizados: string[]
  ) {
    const order = createOrderModel(customerId, itens, enderecoEntrega, total, cuponsUtilizados)
    setOrders((prevOrders) => insertOrder(prevOrders, order))
    setProducts((prevProducts) => applyStockDecrease(prevProducts, itens))
    setCart([])
  }

  function cancelOrder(orderId: string) {
    setOrders((prevOrders) => applyCancelOrder(prevOrders, orderId))
  }

  function confirmOrderReceipt(orderId: string) {
    setOrders((prevOrders) => applyConfirmReceipt(prevOrders, orderId))
  }

  function requestOrderExchange(orderId: string) {
    setOrders((prevOrders) => applyRequestExchange(prevOrders, orderId))
  }

  function shipExchangeItem(orderId: string) {
    setOrders((prevOrders) => applyShipExchangeItem(prevOrders, orderId))
  }

  function updateOrderStatusByAdmin(orderId: string, novoStatus: OrderStatus) {
    setOrders((prevOrders) => applyAdminStatusChange(prevOrders, orderId, novoStatus))
  }

  function addProduct(product: Product) {
    setProducts((prevProducts) => insertProduct(prevProducts, product))
  }

  function updateProduct(id: string, data: Partial<Product>) {
    setProducts((prevProducts) => applyProductUpdate(prevProducts, id, data))
  }

  function toggleProductActive(id: string) {
    setProducts((prevProducts) => applyToggleProductActive(prevProducts, id))
  }

  function runAutoInactivation(precoMinimo: number) {
    const resultado = applyAutoInactivation(products, precoMinimo)
    setProducts(resultado.products)
    return resultado.afetados
  }

  function addStockEntry(productId: string, quantidade: number) {
    setProducts((prevProducts) => applyStockEntry(prevProducts, productId, quantidade))
  }

  // RF0044/RF0045: confirma o recebimento dos itens de uma troca, opcionalmente
  // devolve os itens ao estoque e gera um cupom de troca para o cliente usar
  // em compras futuras.
  function completeExchange(orderId: string, retornaEstoque: boolean) {
    const order = orders.find((o) => o.id === orderId)
    if (!order || order.status !== 'ITEM RECEBIDO') {
      return
    }

    if (retornaEstoque) {
      setProducts((prevProducts) => applyStockReturn(prevProducts, order.itens))
    }

    const cupomGerado: Cupom = {
      id: crypto.randomUUID(),
      codigo: `TROCA-${order.id.slice(0, 6).toUpperCase()}`,
      tipo: 'troca',
      valor: order.total,
      usado: false,
    }

    setCustomers((prevCustomers) =>
      addTestCupomToCustomer(prevCustomers, order.customerId, cupomGerado)
    )
    setLoggedInCustomer((prevCustomer) =>
      addTestCupomModel(prevCustomer, order.customerId, cupomGerado)
    )

    setOrders((prevOrders) =>
      prevOrders.map((o) => (o.id === orderId ? { ...o, status: 'TROCA PROCESSADA' } : o))
    )
  }

  return (
    <AppContext.Provider
      value={{
        customers,
        addCustomer,
        updateCustomer,
        addAddress,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        loggedInCustomer,
        login,
        logout,
        addCard,
        confirmPayment,
        addTestCupom,
        orders,
        placeOrder,
        cancelOrder,
        confirmOrderReceipt,
        requestOrderExchange,
        shipExchangeItem,
        updateOrderStatusByAdmin,
        products,
        addProduct,
        updateProduct,
        toggleProductActive,
        runAutoInactivation,
        addStockEntry,
        completeExchange,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp precisa ser usado dentro de um AppProvider')
  }
  return context
}