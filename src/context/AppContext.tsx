import {createContext, useState, useContext} from 'react'
import type { ReactNode } from 'react'
import type { Customer } from '../types'

type AppContextType = {
    customers: Customer[]
    addCustomer: (customer: Customer) => void
    updateCustomer: (id: string, data: Partial<Customer>) => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
    const [customers, setCustomers] = useState<Customer[]>([])

    function addCustomer(customer: Customer) {
        setCustomers(prevCustomers => [...prevCustomers, customer])
    }

    function updateCustomer(id: string, data: Partial<Customer>) {
        setCustomers((prevCustomers) =>
            prevCustomers.map((customer) => (customer.id === id ? { ...customer, ...data } : customer))
        )
    }

    return (
        <AppContext.Provider value={{ customers, addCustomer, updateCustomer }}>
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