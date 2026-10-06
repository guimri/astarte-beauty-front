/* Efeitos da aplicação, montados uma única vez.
   - RF0031: carga do carrinho do cliente logado a partir do backend.
   - RN0027: recálculo do ranking dos clientes a partir das compras efetivadas. */

import { useEffect } from 'react'
import { useAppStore } from './AppStoreContext'
import { useCartController } from './useCartController'
import { applyRankingRecalculation, calculateRanking } from '../models/CustomerModel'

/* RF0031 - o carrinho fica no backend: ao entrar (ou sair) da conta, a visão
   local é recarregada a partir da API */
function CartLoader() {
  const { loadCart } = useCartController()

  useEffect(() => {
    loadCart()
  }, [loadCart])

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
      <CartLoader />
      <RankingWatcher />
    </>
  )
}
