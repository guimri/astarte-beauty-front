import {createContext, useState, useContext} from 'react'
import type { ReactNode } from 'react'
import type { Customer, CartItem, Product } from '../types'

type AppContextType = {
    customers: Customer[]
    addCustomer: (customer: Customer) => void
    updateCustomer: (id: string, data: Partial<Customer>) => void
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
        setCustomers(prevCustomers => [...prevCustomers, customer])
    }

    function updateCustomer(id: string, data: Partial<Customer>) {
        setCustomers((prevCustomers) =>
            prevCustomers.map((customer) => (customer.id === id ? { ...customer, ...data } : customer))
        )
    }

    function login(email: string, senha: string) {
        const found = customers.find((c) => c.email === email && c.senha === senha)

        if (!found) {
            return false
        }

        if (!found.ativo) {
            return false
        }

        setLoggedInCustomer(found)
        return true
    }

    function logout() {
        setLoggedInCustomer(null)
    }

    function addToCart(product: Product, quantidade: number) {
        setCart((prevCart) => {
            const existingItem = prevCart.find((item) => item.product.id === product.id)

            if (existingItem) {
                const updatedCart = Math.min(existingItem.quantidade + quantidade, product.estoque)
                return prevCart.map((item) =>
                    item.product.id === product.id ? { ...item, quantidade: updatedCart } : item
                )
            }

            return [...prevCart, { product, quantidade: Math.min(quantidade, product.estoque) }]

        })
    }

    function updateCartQuantity(productId: string, quantidade: number) {
        setCart((prevCart) =>
            prevCart.map((item) =>
                item.product.id === productId ? { ...item, quantidade: Math.min(quantidade, item.product.estoque) } : item
            )
        )
    }

    function removeFromCart(productId: string) {
        setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId))
    }

    return (
        <AppContext.Provider 
            value={{ 
                customers,
                addCustomer,
                updateCustomer,
                cart,
                addToCart,
                updateCartQuantity,
                removeFromCart,
                loggedInCustomer,
                login,
                logout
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