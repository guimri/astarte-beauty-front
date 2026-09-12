/* Controller de vendas, pagamento e trocas.
   RF0033 a RF0045, RN0028, RN0031 a RN0046. */

import { useAppStore } from './AppStoreContext'
import type { CartaoAplicado, Cupom, Order, OrderStatus, Pagamento } from '../models/types'
import {
  applyAdminStatusChange,
  applyAuthorizationResult,
  applyExchangedQuantities,
  applyStatusChange,
  cartToOrderItems,
  createOrder,
  getAllowedNextStatus,
  getCustomerOrders,
  insertOrder,
  orderItemsAsQuantities,
} from '../models/OrderModel'
import {
  authorizePayment,
  calculateCupomChange,
  calculateRemainingAfterCupons,
  createCupom,
  toCartaoAplicado,
  toCupomAplicado,
  validateCardAllocations,
  validateCupomSelection,
  validateCupons,
  validateOnlyOnePromotionalCupom,
  type CardAllocation,
} from '../models/PaymentModel'
import { applyReleaseReserve, applyStockDecrease, applyStockReturn } from '../models/StockModel'
import { applyAddCupom, applyMarkCuponsAsUsed } from '../models/CustomerModel'
import {
  applyExchangeReceipt,
  applyExchangeStatus,
  buildExchangeItems,
  createExchangeRequest,
  exchangeItemsAsQuantities,
  getCustomerExchanges,
  insertExchange,
  validateExchangeSelection,
  type ExchangeSelection,
} from '../models/ExchangeModel'
import { calculateCartTotal, emptyCart, syncCartWithStock } from '../models/CartModel'
import { formatCurrencyBRL } from '../models/Format'
import type { ActionResult } from './useSessionController'

const DELAY_AUTORIZACAO_MS = 1500

const sucesso = (mensagem?: string): ActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): ActionResult => ({ ok: false, erros })

export type CheckoutPayload = {
  enderecoId: string
  cupomIds: string[]
  alocacoes: CardAllocation[]
  frete: number
  simularRecusa: boolean
}

export function useSalesController() {
  const store = useAppStore()
  const {
    orders,
    setOrders,
    exchanges,
    setExchanges,
    customers,
    setCustomers,
    products,
    setProducts,
    cart,
    setCart,
    loggedInCustomer,
    systemParams,
    notify,
    log,
  } = store

  /* RN0037 / RN0038 - retorno simulado da operadora define APROVADA ou REPROVADA.
     A baixa de estoque (RN0028) só acontece quando a compra é aprovada. */
  function agendarAutorizacao(order: Order, simularRecusa: boolean) {
    window.setTimeout(() => {
      const autorizacao = authorizePayment(
        order.pagamento.cartoes,
        order.pagamento.cupons,
        simularRecusa
      )

      const quantidades = orderItemsAsQuantities(order)

      setOrders((prev) => applyAuthorizationResult(prev, order.id, autorizacao.aprovado, autorizacao.mensagem))

      if (autorizacao.aprovado) {
        setProducts((prev) => applyStockDecrease(prev, quantidades))
        notify(
          order.customerId,
          `Compra ${order.numero} aprovada`,
          'O pagamento foi validado pela operadora e sua compra está aprovada. Em breve ela será despachada.'
        )
      } else {
        /* RN0028 - itens de compra não aprovada são desbloqueados e mantidos em estoque */
        setProducts((prev) => applyReleaseReserve(prev, quantidades))

        /* cupons utilizados voltam a ficar disponíveis */
        setCustomers((prev) =>
          prev.map((customer) =>
            customer.id === order.customerId
              ? {
                  ...customer,
                  cupons: customer.cupons.map((cupom) =>
                    order.pagamento.cupons.some((aplicado) => aplicado.cupomId === cupom.id)
                      ? { ...cupom, usado: false }
                      : cupom
                  ),
                }
              : customer
          )
        )

        notify(
          order.customerId,
          `Compra ${order.numero} reprovada`,
          `${autorizacao.mensagem} Os itens foram desbloqueados e os cupons utilizados voltaram para a sua conta.`
        )
      }

      log('Venda', 'ALTERACAO', `Retorno da operadora para a compra ${order.numero}`, autorizacao)
    }, DELAY_AUTORIZACAO_MS)
  }

  /* RF0033 / RF0038 - finalização da compra */
  function placeOrder(payload: CheckoutPayload): ActionResult & { orderId?: string } {
    if (!loggedInCustomer) {
      return falha(['É necessário estar logado para finalizar a compra.'])
    }

    if (cart.itens.length === 0) {
      return falha(['Seu carrinho está vazio.'])
    }

    /* RN0032 - revalida o estoque imediatamente antes de fechar a compra */
    const sincronizacao = syncCartWithStock(cart, products)
    if (sincronizacao.alterou) {
      setCart(sincronizacao.cart)
      setProducts((prev) => applyReleaseReserve(prev, sincronizacao.liberacoes))
      sincronizacao.avisos.forEach((aviso) =>
        notify(loggedInCustomer.id, 'Disponibilidade alterada', aviso)
      )
      return falha(sincronizacao.avisos)
    }

    const endereco = loggedInCustomer.enderecos.find((item) => item.id === payload.enderecoId)
    if (!endereco) {
      return falha(['Selecione um endereço de entrega.'])
    }
    if (!endereco.tipos.includes('ENTREGA')) {
      return falha(['O endereço selecionado não está marcado como endereço de entrega.'])
    }

    const cuponsSelecionados = loggedInCustomer.cupons.filter((cupom) =>
      payload.cupomIds.includes(cupom.id)
    )

    const subtotal = calculateCartTotal(cart)
    const total = Number((subtotal + payload.frete).toFixed(2))

    /* RN0037 - validade e veracidade dos cupons */
    const validadeCupons = validateCupons(cuponsSelecionados, loggedInCustomer.id)
    if (!validadeCupons.valido) {
      return falha([validadeCupons.mensagem!])
    }

    /* RN0033 - apenas um cupom promocional por compra */
    const promocional = validateOnlyOnePromotionalCupom(cuponsSelecionados)
    if (!promocional.valido) {
      return falha([promocional.mensagem!])
    }

    /* RN0036 - não permitir cupons desnecessários */
    const selecao = validateCupomSelection(total, cuponsSelecionados)
    if (!selecao.valido) {
      return falha([selecao.mensagem!])
    }

    const restante = calculateRemainingAfterCupons(total, cuponsSelecionados)

    /* RN0034 / RN0035 - valor mínimo por cartão */
    const validacaoCartoes = validateCardAllocations(
      payload.alocacoes,
      restante,
      systemParams.valorMinimoPorCartao,
      cuponsSelecionados.length > 0
    )
    if (!validacaoCartoes.valido) {
      return falha([validacaoCartoes.mensagem!])
    }

    const cartoesAplicados: CartaoAplicado[] = payload.alocacoes.map((alocacao) => {
      const cartao = loggedInCustomer.cartoes.find((item) => item.id === alocacao.cartaoId)!
      return toCartaoAplicado(cartao, alocacao.valor)
    })

    /* RN0036 - excedente dos cupons gera um novo cupom de troca */
    const troco = calculateCupomChange(total, cuponsSelecionados)
    const cupomTroco: Cupom | null =
      troco > 0 ? createCupom(loggedInCustomer.id, troco, 'TROCA', 'TROCO') : null

    const pagamento: Pagamento = {
      cupons: cuponsSelecionados.map(toCupomAplicado),
      cartoes: cartoesAplicados,
      cupomTrocaGeradoId: cupomTroco?.id,
    }

    const order = createOrder(
      orders,
      loggedInCustomer.id,
      cartToOrderItems(cart),
      endereco,
      subtotal,
      payload.frete,
      pagamento
    )

    setOrders((prev) => insertOrder(prev, order))
    setCustomers((prev) => {
      const comCuponsUsados = applyMarkCuponsAsUsed(prev, loggedInCustomer.id, payload.cupomIds)
      return cupomTroco ? applyAddCupom(comCuponsUsados, loggedInCustomer.id, cupomTroco) : comCuponsUsados
    })
    setCart(emptyCart())

    log('Venda', 'INSERCAO', `Finalização da compra ${order.numero}`, {
      id: order.id,
      total: order.total,
      cupons: payload.cupomIds,
    })

    if (cupomTroco) {
      notify(
        loggedInCustomer.id,
        'Cupom de troca gerado',
        `Seus cupons superaram o valor da compra. Geramos o cupom ${cupomTroco.codigo} no valor de ${formatCurrencyBRL(cupomTroco.valor)}.`
      )
    }

    agendarAutorizacao(order, payload.simularRecusa)

    return { ...sucesso('Compra finalizada. Aguardando validação da forma de pagamento.'), orderId: order.id }
  }

  function cancelOrder(orderId: string): ActionResult {
    const order = orders.find((item) => item.id === orderId)
    if (!order) {
      return falha(['Pedido não encontrado.'])
    }

    const quantidades = orderItemsAsQuantities(order)

    if (order.status === 'APROVADA') {
      /* a baixa já havia ocorrido: os itens voltam ao estoque */
      setProducts((prev) => applyStockReturn(prev, quantidades))
    } else if (order.status === 'EM PROCESSAMENTO') {
      setProducts((prev) => applyReleaseReserve(prev, quantidades))
    } else {
      return falha(['Este pedido não pode mais ser cancelado.'])
    }

    setOrders((prev) => applyStatusChange(prev, orderId, 'CANCELADA', 'Cliente'))
    log('Venda', 'ALTERACAO', `Cancelamento da compra ${order.numero}`, { id: orderId })

    return sucesso('Pedido cancelado.')
  }

  /* RF0039 / RF0040 + RN0039 / RN0040 */
  function updateOrderStatusByAdmin(orderId: string, novoStatus: OrderStatus): ActionResult {
    const order = orders.find((item) => item.id === orderId)
    if (!order) {
      return falha(['Pedido não encontrado.'])
    }

    if (!getAllowedNextStatus(order.status).includes(novoStatus)) {
      return falha(['Transição de status não permitida para este pedido.'])
    }

    const responsavel = loggedInCustomer?.nome ?? 'Administração'
    setOrders((prev) => applyAdminStatusChange(prev, orderId, novoStatus, responsavel))

    notify(
      order.customerId,
      `Compra ${order.numero}: ${novoStatus}`,
      novoStatus === 'EM TRANSPORTE'
        ? 'Sua compra foi despachada e está a caminho do endereço de entrega.'
        : 'Sua compra foi marcada como entregue. Agora você pode solicitar troca de itens, se precisar.'
    )

    log('Venda', 'ALTERACAO', `Alteração de status da compra ${order.numero} para ${novoStatus}`, {
      id: orderId,
      status: novoStatus,
    })

    return sucesso(`Pedido marcado como ${novoStatus}.`)
  }

  /* RF0041 + RN0041 / RN0043 - solicitação de troca por item */
  function requestExchange(orderId: string, selecao: ExchangeSelection[]): ActionResult {
    const order = orders.find((item) => item.id === orderId)
    if (!order) {
      return falha(['Pedido não encontrado.'])
    }

    const erros = validateExchangeSelection(order, selecao)
    if (erros.length > 0) {
      return falha(erros)
    }

    const itens = buildExchangeItems(order, selecao)
    const exchange = createExchangeRequest(exchanges, order, itens)

    setExchanges((prev) => insertExchange(prev, exchange))
    setOrders((prev) => {
      const comQuantidades = applyExchangedQuantities(
        prev,
        orderId,
        itens.map((item) => ({ productId: item.productId, quantidade: item.quantidade }))
      )

      /* RN0041 - troca de toda a compra leva o pedido ao status EM TROCA */
      return exchange.compraCompleta
        ? applyStatusChange(comQuantidades, orderId, 'EM TROCA', 'Cliente')
        : comQuantidades
    })

    log('Troca', 'INSERCAO', `Pedido de troca ${exchange.numero} da compra ${order.numero}`, exchange)

    return sucesso(
      `Pedido de troca ${exchange.numero} registrado com status EM TROCA. Aguarde a autorização.`
    )
  }

  /* RF0042 + RN0046 - autorização da troca e notificação ao cliente */
  function authorizeExchange(exchangeId: string, autorizar: boolean): ActionResult {
    const exchange = exchanges.find((item) => item.id === exchangeId)
    if (!exchange) {
      return falha(['Pedido de troca não encontrado.'])
    }

    if (exchange.status !== 'EM TROCA') {
      return falha(['Este pedido de troca já foi avaliado.'])
    }

    if (autorizar) {
      setExchanges((prev) => applyExchangeStatus(prev, exchangeId, 'TROCA AUTORIZADA'))

      if (exchange.compraCompleta) {
        setOrders((prev) =>
          applyStatusChange(prev, exchange.orderId, 'TROCA AUTORIZADA', loggedInCustomer?.nome ?? 'Administração')
        )
      }

      notify(
        exchange.customerId,
        `Troca ${exchange.numero} autorizada`,
        'Sua solicitação de troca foi autorizada. Despache os itens e informe o envio em "Meus pedidos".'
      )
    } else {
      setExchanges((prev) => applyExchangeStatus(prev, exchangeId, 'TROCA NEGADA'))

      /* a reserva de troca dos itens é desfeita */
      setOrders((prev) =>
        applyExchangedQuantities(
          prev,
          exchange.orderId,
          exchange.itens.map((item) => ({ productId: item.productId, quantidade: -item.quantidade }))
        )
      )

      if (exchange.compraCompleta) {
        setOrders((prev) =>
          applyStatusChange(prev, exchange.orderId, 'ENTREGUE', loggedInCustomer?.nome ?? 'Administração')
        )
      }

      notify(
        exchange.customerId,
        `Troca ${exchange.numero} negada`,
        'Sua solicitação de troca não foi autorizada. Entre em contato para mais detalhes.'
      )
    }

    log('Troca', 'ALTERACAO', `${autorizar ? 'Autorização' : 'Negativa'} da troca ${exchange.numero}`, {
      id: exchangeId,
    })

    return sucesso(autorizar ? 'Troca autorizada.' : 'Troca negada.')
  }

  /* RF0044 / RF0045 + RN0042 - recebimento dos itens, reentrada opcional em
     estoque e geração do cupom de troca para o cliente. */
  function confirmExchangeReceipt(exchangeId: string, retornaEstoque: boolean): ActionResult {
    const exchange = exchanges.find((item) => item.id === exchangeId)
    if (!exchange) {
      return falha(['Pedido de troca não encontrado.'])
    }

    if (exchange.status !== 'TROCA AUTORIZADA') {
      return falha(['Só é possível confirmar o recebimento de trocas autorizadas.'])
    }

    const cupom = createCupom(exchange.customerId, exchange.valor, 'TROCA', 'TROCA')

    if (retornaEstoque) {
      /* RF0054 - reentrada dos itens em estoque */
      setProducts((prev) => applyStockReturn(prev, exchangeItemsAsQuantities(exchange)))
    }

    setExchanges((prev) => applyExchangeReceipt(prev, exchangeId, retornaEstoque, cupom.id))
    setCustomers((prev) => applyAddCupom(prev, exchange.customerId, cupom))

    if (exchange.compraCompleta) {
      setOrders((prev) =>
        applyStatusChange(prev, exchange.orderId, 'TROCADO', loggedInCustomer?.nome ?? 'Administração')
      )
    }

    notify(
      exchange.customerId,
      `Cupom de troca ${cupom.codigo} disponível`,
      `Recebemos os itens da troca ${exchange.numero}. Geramos o cupom ${cupom.codigo} no valor de ${formatCurrencyBRL(cupom.valor)} para usar em compras futuras.`
    )

    log('Troca', 'ALTERACAO', `Recebimento da troca ${exchange.numero}`, {
      id: exchangeId,
      retornaEstoque,
      cupom: cupom.codigo,
    })

    return sucesso(`Troca concluída e cupom ${cupom.codigo} gerado para o cliente.`)
  }

  function customerOrders(customerId: string) {
    return getCustomerOrders(orders, customerId)
  }

  function customerExchanges(customerId: string) {
    return getCustomerExchanges(exchanges, customerId)
  }

  function orderExchanges(orderId: string) {
    return exchanges.filter((exchange) => exchange.orderId === orderId)
  }

  return {
    orders,
    exchanges,
    customers,
    placeOrder,
    cancelOrder,
    updateOrderStatusByAdmin,
    requestExchange,
    authorizeExchange,
    confirmExchangeReceipt,
    customerOrders,
    customerExchanges,
    orderExchanges,
  }
}
