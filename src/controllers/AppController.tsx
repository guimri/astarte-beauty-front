import { createContext, useState, useContext } from 'react'
import type { ReactNode } from 'react'
import type { Customer, CartItem, Product, Address, CreditCard, Cupom } from '../models/types'
import {
  findCustomerByCredentials,
  insertCustomer,
  applyCustomerUpdate,
  applyAddressToCustomers,
  applyAddressToLoggedInCustomer,
} from '../models/CustomerModel'
import { applyAddToCart, applyUpdateQuantity, applyRemoveFromCart } from '../models/CartModel'

type AppContextType = {
  customers: Customer[]
  addCustomer: (customer: Customer) => void
  updateCustomer: (id: string, data: Partial<Customer>) => void
  addAddress: (customerId: string, address: Address) => void
  cart: CartItem[]
  addToCart: (product: Product, quantidade: number) => void
  updateCartQuantity: (productId: string, quantidade: number) => void
  removeFromCart: (productId: string) => void
  loggedInCustomer?: Customer | null
  login: (email: string, senha: string) => boolean
  logout: () => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loggedInCustomer, setLoggedInCustomer] = useState<Customer | null>(null)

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
