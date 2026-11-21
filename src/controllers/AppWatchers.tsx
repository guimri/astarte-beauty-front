/* Efeitos da aplicação, montados uma única vez.
   - RF0031 / RN0044: carga (e releitura periódica) do carrinho do cliente logado.
   - RN0032 / RN0044 / RN0046: notificações do cliente logado.
   - RN0027: recálculo do ranking dos clientes a partir das compras efetivadas. */

import { useEffect, useRef } from 'react'
import { useAppStore } from './AppStoreContext'
import { useCartController } from './useCartController'
import { useSessionController } from './useSessionController'
import { applyRankingRecalculation, calculateRanking } from '../models/CustomerModel'
import { notificationsApi, toNotification } from '../api/supportApi'

const INTERVALO_ATUALIZACAO_MS = 15000

/* RNF0033 - ao recarregar a página (F5), restaura a sessão do token salvo */
function SessionRestorer() {
  const { restaurandoSessao } = useAppStore()
  const { restaurarSessao } = useSessionController()
  const iniciada = useRef(false)

  useEffect(() => {
    if (restaurandoSessao && !iniciada.current) {
      iniciada.current = true // uma única restauração, mesmo com o StrictMode
      restaurarSessao()
    }
  }, [restaurandoSessao, restaurarSessao])

  return null
}

/* RF0031 - o carrinho fica no backend: ao entrar (ou sair) da conta, a visão
   local é recarregada a partir da API */
function CartLoader() {
  const { loadCart } = useCartController()

  useEffect(() => {
    loadCart(false)
    /* RN0044 - relê o carrinho periodicamente para refletir a expiração do bloqueio;
       a revalidação do estoque (RN0032) fica para a abertura do carrinho */
    const timer = window.setInterval(() => loadCart(false), INTERVALO_ATUALIZACAO_MS)
    return () => window.clearInterval(timer)
  }, [loadCart])

  return null
}

/* RN0032 / RN0044 / RN0046 - notificações do cliente logado, lidas da API */
function NotificationsLoader() {
  const { loggedInCustomerId, setNotifications } = useAppStore()

  useEffect(() => {
    if (!loggedInCustomerId) {
      return
    }
    const carregar = () =>
      notificationsApi
        .listar(loggedInCustomerId)
        .then((remotas) =>
          setNotifications((prev) => [
            ...prev.filter((n) => n.customerId !== loggedInCustomerId),
            ...remotas.map((n) => toNotification(n, loggedInCustomerId)),
          ])
        )
        .catch(() => {
          /* sem notificações novas se a API estiver indisponível */
        })
    carregar()
    const timer = window.setInterval(carregar, INTERVALO_ATUALIZACAO_MS)
    return () => window.clearInterval(timer)
  }, [loggedInCustomerId, setNotifications])

  return null
}

function RankingWatcher() {
  const { customers, setCustomers, orders } = useAppStore()

  useEffect(() => {
    const precisaAtualizar = customers.some(
      (customer) => customer.ranking !== calculateRanking(customer.id, orders)
    )

    if (precisaAtualizar) {
      setCustomers((prev) => applyRankingRecalculation(prev, orders))
    }
  }, [customers, orders, setCustomers])

  return null
}

export function AppWatchers() {
  return (
    <>
      <SessionRestorer />
      <CartLoader />
      <NotificationsLoader />
      <RankingWatcher />
    </>
  )
}
