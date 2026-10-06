/* Contexto e contrato do estado central da aplicação.
   Separado do provider para manter o arquivo de componente exportando apenas
   componentes. */

import { createContext, useContext } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type {
  Cart,
  Customer,
  ExchangeRequest,
  LogEntry,
  Notification,
  Order,
  Product,
  StockEntry,
  SystemParams,
} from '../models/types'
import type { FeedbackWeights } from '../models/RecommendationModel'

export type AppStoreValue = {
  customers: Customer[]
  setCustomers: Dispatch<SetStateAction<Customer[]>>
  loggedInCustomerId: string | null
  setLoggedInCustomerId: Dispatch<SetStateAction<string | null>>
  loggedInCustomer: Customer | null
  products: Product[]
  setProducts: Dispatch<SetStateAction<Product[]>>
  /* recarrega o catálogo do backend (RF0015), ex.: após mexer no carrinho,
     para refletir o estoque disponível atualizado */
  refreshProducts: () => Promise<void>
  cart: Cart
  setCart: Dispatch<SetStateAction<Cart>>
  orders: Order[]
  setOrders: Dispatch<SetStateAction<Order[]>>
  exchanges: ExchangeRequest[]
  setExchanges: Dispatch<SetStateAction<ExchangeRequest[]>>
  stockEntries: StockEntry[]
  setStockEntries: Dispatch<SetStateAction<StockEntry[]>>
  notifications: Notification[]
  setNotifications: Dispatch<SetStateAction<Notification[]>>
  logs: LogEntry[]
  systemParams: SystemParams
  setSystemParams: Dispatch<SetStateAction<SystemParams>>
  chatFeedback: FeedbackWeights
  setChatFeedback: Dispatch<SetStateAction<FeedbackWeights>>
  preferencias: string[]
  setPreferencias: Dispatch<SetStateAction<string[]>>
  /* RNF0012 - registra a operação de escrita no log de transações */
  log: (entidade: string, operacao: LogEntry['operacao'], descricao: string, dados: unknown) => void
  notify: (customerId: string, titulo: string, mensagem: string) => void
}

export const AppStoreContext = createContext<AppStoreValue | undefined>(undefined)

export function useAppStore(): AppStoreValue {
  const context = useContext(AppStoreContext)
  if (!context) {
    throw new Error('useAppStore precisa ser usado dentro de um AppStoreProvider')
  }
  return context
}
