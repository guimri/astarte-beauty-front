/* Estado central da aplicação.
   Os dados vêm do backend (catálogo, sessão, carrinho, pedidos, trocas e
   notificações); o Store só guarda o que as telas já leram da API.
   O Store guarda apenas os dados e os utilitários transversais (log e
   notificação). Toda regra de negócio vive nos Models e é orquestrada pelos
   controllers de domínio (useSessionController, useCatalogController, ...). */

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  Cart,
  Customer,
  ExchangeRequest,
  LogEntry,
  Notification,
  Order,
  Product,
  SystemParams,
} from '../models/types'
import { DEFAULT_SYSTEM_PARAMS } from '../models/DomainData'
import { emptyCart } from '../models/CartModel'
import { createLogEntry, insertLog } from '../models/LogModel'
import { createNotification } from '../models/NotificationModel'
import { AppStoreContext, type AppStoreValue } from './AppStoreContext'
import { productsApi, toProduct } from '../api/productsApi'
import { temTokenSalvo } from '../api/http'


export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loggedInCustomerId, setLoggedInCustomerId] = useState<string | null>(null)
  const [restaurandoSessao, setRestaurandoSessao] = useState(temTokenSalvo)
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<Cart>(emptyCart())
  const [orders, setOrders] = useState<Order[]>([])
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [systemParams, setSystemParams] = useState<SystemParams>(DEFAULT_SYSTEM_PARAMS)

  const refreshProducts = useCallback(async () => {
    try {
      const remotos = await productsApi.buscar({ ativo: true })
      setProducts(remotos.map(toProduct))
    } catch {
      /* backend fora do ar: o catálogo fica vazio em vez de quebrar a aplicação */
    }
  }, [])

  useEffect(() => {
    productsApi
      .buscar({ ativo: true })
      .then((remotos) => setProducts(remotos.map(toProduct)))
      .catch(() => {
        /* backend fora do ar: o catálogo fica vazio em vez de quebrar a aplicação */
      })
  }, [])

  /* o usuário logado é derivado da lista de clientes: qualquer alteração no
     cadastro reflete imediatamente na sessão, sem estado duplicado */
  const loggedInCustomer = useMemo(
    () => customers.find((customer) => customer.id === loggedInCustomerId) ?? null,
    [customers, loggedInCustomerId]
  )

  const log = useCallback(
    (entidade: string, operacao: LogEntry['operacao'], descricao: string, dados: unknown) => {
      const usuario = loggedInCustomer
        ? `${loggedInCustomer.nome} (${loggedInCustomer.codigo})`
        : 'Visitante'
      setLogs((prev) => insertLog(prev, createLogEntry(usuario, entidade, operacao, descricao, dados)))
    },
    [loggedInCustomer]
  )

  const notify = useCallback((customerId: string, titulo: string, mensagem: string) => {
    setNotifications((prev) => [...prev, createNotification(customerId, titulo, mensagem)])
  }, [])

  const value: AppStoreValue = {
    customers,
    setCustomers,
    loggedInCustomerId,
    setLoggedInCustomerId,
    restaurandoSessao,
    setRestaurandoSessao,
    loggedInCustomer,
    products,
    setProducts,
    refreshProducts,
    cart,
    setCart,
    orders,
    setOrders,
    exchanges,
    setExchanges,
    notifications,
    setNotifications,
    logs,
    systemParams,
    setSystemParams,
    log,
    notify,
  }

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}
