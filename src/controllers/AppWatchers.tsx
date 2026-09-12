/* Efeitos periódicos da aplicação, montados uma única vez.
   - RN0044: aviso e expiração do bloqueio dos itens do carrinho.
   - RN0027: recálculo do ranking dos clientes a partir das compras efetivadas. */

import { useEffect } from 'react'
import { useAppStore } from './AppStoreContext'
import { useCartController } from './useCartController'
import { applyRankingRecalculation, calculateRanking } from '../models/CustomerModel'

const INTERVALO_VERIFICACAO_MS = 10000

function CartExpirationWatcher() {
  const { expirado, precisaAvisar, expireCart, warnExpiration } = useCartController()

  useEffect(() => {
    if (expirado) {
      expireCart()
      return
    }
    if (precisaAvisar) {
      warnExpiration()
    }
  }, [expirado, precisaAvisar, expireCart, warnExpiration])

  /* revalida periodicamente mesmo sem interação do usuário */
  const { setCart } = useAppStore()
  useEffect(() => {
    const timer = window.setInterval(() => setCart((prev) => ({ ...prev })), INTERVALO_VERIFICACAO_MS)
    return () => window.clearInterval(timer)
  }, [setCart])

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
      <CartExpirationWatcher />
      <RankingWatcher />
    </>
  )
}
