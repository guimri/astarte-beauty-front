/* RF0025 (visão do cliente), RF0041, RN0043 e acompanhamento de status.
   Os pedidos do cliente logado vêm do backend (GET /pedidos). */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSessionController } from '../../controllers/useSessionController'
import { useSalesController } from '../../controllers/useSalesController'
import { useAppStore } from '../../controllers/AppStoreContext'
import { ordersApi, toOrder } from '../../api/ordersApi'
import Modal from '../components/Modal'
import Feedback from '../components/Feedback'
import type { Order } from '../../models/types'
import { canRequestExchange, getExchangeableItems, getStatusTone } from '../../models/OrderModel'
import { getExchangeTone } from '../../models/ExchangeModel'
import { formatBRL, formatDate, formatDateTime } from '../../utils/masks'

function Orders() {
  const { loggedInCustomer } = useSessionController()
  const { customerOrders, customerExchanges, orderExchanges, requestExchange } = useSalesController()
  const { setOrders } = useAppStore()

  const [pedidoEmTroca, setPedidoEmTroca] = useState<Order | null>(null)
  const [quantidades, setQuantidades] = useState<Record<string, number>>({})
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [detalhes, setDetalhes] = useState<Record<string, boolean>>({})

  /* RF0025 - substitui os pedidos locais do cliente pelos registrados no backend */
  const clienteId = loggedInCustomer?.id
  useEffect(() => {
    if (!clienteId) {
      return
    }
    ordersApi
      .listar(clienteId)
      .then((remotos) =>
        setOrders((prev) => [
          ...prev.filter((order) => order.customerId !== clienteId),
          ...remotos.map((remoto) => toOrder(remoto, clienteId)),
        ])
      )
      .catch(() => setErros(['Não foi possível carregar seus pedidos.']))
  }, [clienteId, setOrders])

  if (!loggedInCustomer) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Entre para ver seus pedidos</h1>
        <p>Você precisa estar logado para acompanhar suas compras.</p>
        <Link to="/entrar">
          <button style={{ marginTop: 'var(--space-4)' }}>Acessar minha conta</button>
        </Link>
      </div>
    )
  }

  const pedidos = customerOrders(loggedInCustomer.id)
  const trocas = customerExchanges(loggedInCustomer.id)

  function abrirTroca(order: Order) {
    setErros([])
    setSucesso('')
    setQuantidades({})
    setPedidoEmTroca(order)
  }

  function confirmarTroca() {
    if (!pedidoEmTroca) {
      return
    }

    const selecao = Object.entries(quantidades).map(([productId, quantidade]) => ({
      productId,
      quantidade,
    }))

    const resultado = requestExchange(pedidoEmTroca.id, selecao)

    if (resultado.ok) {
      setPedidoEmTroca(null)
      setSucesso(resultado.mensagem ?? '')
      setErros([])
    } else {
      setErros(resultado.erros)
    }
  }

  return (
    <div className="page">
      <p className="eyebrow tracking-luxe">Histórico de transações</p>
      <h1>Meus pedidos</h1>

      <Feedback erros={pedidoEmTroca ? [] : erros} sucesso={sucesso} />

      {pedidos.length === 0 && (
        <p style={{ color: 'var(--color-muted-foreground)' }}>Você ainda não realizou compras.</p>
      )}

      <div className="stack" style={{ marginTop: 'var(--space-5)' }}>
        {pedidos.map((order) => {
          const trocasDoPedido = orderExchanges(order.id)

          return (
            <div key={order.id} className="card" style={{ maxWidth: 'none' }} data-cy={`pedido-${order.numero}`}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                    Pedido {order.numero}
                  </p>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    {formatDate(order.dataCriacao)}
                  </p>
                </div>
                <span
                  className={`status-badge tracking-luxe status-badge--${getStatusTone(order.status)}`}
                  data-cy="pedido-status"
                >
                  {order.status}
                </span>
              </div>

              <p className="price" style={{ margin: 'var(--space-3) 0 0' }}>
                {formatBRL(order.total)}
              </p>
              <p className="eyebrow" style={{ margin: 0 }}>
                Subtotal {formatBRL(order.subtotal)} + frete {formatBRL(order.frete)}
              </p>

              <p style={{ fontSize: '0.9rem', marginTop: 'var(--space-3)' }}>
                Entrega: {order.enderecoEntrega.nomeEndereco} —{' '}
                {order.enderecoEntrega.tipoLogradouro} {order.enderecoEntrega.logradouro},{' '}
                {order.enderecoEntrega.numero}, {order.enderecoEntrega.cidade}/
                {order.enderecoEntrega.estado}
              </p>

              <ul style={{ fontSize: '0.9rem' }}>
                {order.itens.map((item) => (
                  <li key={item.productId}>
                    {item.quantidade}× {item.nome} — {formatBRL(item.precoUnitario)}
                    {item.quantidadeTrocada > 0 && ` (${item.quantidadeTrocada} em troca)`}
                  </li>
                ))}
              </ul>

              {order.pagamento.autorizacao && (
                <p
                  className="eyebrow"
                  style={{
                    color: order.pagamento.autorizacao.aprovado
                      ? 'var(--color-success)'
                      : 'var(--color-danger)',
                  }}
                >
                  {order.pagamento.autorizacao.mensagem}
                </p>
              )}

              {order.status === 'EM PROCESSAMENTO' && (
                <p className="eyebrow" style={{ color: 'var(--color-amber)' }}>
                  Pedido registrado e em processamento.
                </p>
              )}

              <div className="row" style={{ marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
                {/* RF0041 / RN0043 - troca somente de itens entregues */}
                {canRequestExchange(order) && (
                  <button className="btn-outline" onClick={() => abrirTroca(order)}>
                    Solicitar troca de itens
                  </button>
                )}

                <button
                  className="btn-ghost"
                  onClick={() => setDetalhes((prev) => ({ ...prev, [order.id]: !prev[order.id] }))}
                >
                  {detalhes[order.id] ? 'Ocultar detalhes' : 'Ver detalhes'}
                </button>
              </div>

              {detalhes[order.id] && (
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <hr />
                  <p className="eyebrow tracking-luxe">Formas de pagamento</p>
                  <ul style={{ fontSize: '0.85rem' }}>
                    {order.pagamento.cupons.map((cupom) => (
                      <li key={cupom.cupomId}>
                        Cupom {cupom.codigo} ({cupom.tipo === 'TROCA' ? 'troca' : 'promocional'}) —{' '}
                        {formatBRL(cupom.valor)}
                      </li>
                    ))}
                    {order.pagamento.cartoes.map((cartao, index) => (
                      <li key={`${cartao.final}-${index}`}>
                        {cartao.bandeira} •••• {cartao.final} — {formatBRL(cartao.valor)}
                      </li>
                    ))}
                    {order.pagamento.cupons.length === 0 && order.pagamento.cartoes.length === 0 && (
                      <li>Nenhuma forma de pagamento registrada.</li>
                    )}
                  </ul>

                  <p className="eyebrow tracking-luxe">Histórico de status</p>
                  <ul style={{ fontSize: '0.85rem' }}>
                    {order.historico.map((evento, index) => (
                      <li key={`${evento.status}-${index}`}>
                        {evento.status} — {formatDateTime(evento.data)} ({evento.responsavel})
                      </li>
                    ))}
                  </ul>

                  {trocasDoPedido.length > 0 && (
                    <>
                      <p className="eyebrow tracking-luxe">Pedidos de troca</p>
                      <ul style={{ fontSize: '0.85rem' }}>
                        {trocasDoPedido.map((troca) => (
                          <li key={troca.id}>
                            {troca.numero} — {troca.status} — {formatBRL(troca.valor)}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {trocas.length > 0 && (
        <>
          <h2 style={{ marginTop: 'var(--space-7)' }}>Minhas trocas</h2>
          <table className="admin-table" style={{ marginTop: 'var(--space-4)' }}>
            <thead>
              <tr>
                <th>Troca</th>
                <th>Pedido</th>
                <th>Itens</th>
                <th>Valor</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {trocas.map((troca) => (
                <tr key={troca.id}>
                  <td>{troca.numero}</td>
                  <td>{troca.orderNumero}</td>
                  <td>
                    {troca.itens.map((item) => (
                      <div key={item.productId} style={{ fontSize: '0.85rem' }}>
                        {item.quantidade}× {item.nome}
                      </div>
                    ))}
                  </td>
                  <td className="price">{formatBRL(troca.valor)}</td>
                  <td>
                    <span className={`status-badge status-badge--${getExchangeTone(troca.status)}`}>
                      {troca.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {/* RF0041 - seleção de itens e quantidades para troca */}
      {pedidoEmTroca && (
        <Modal
          title={`Solicitar troca — ${pedidoEmTroca.numero}`}
          onClose={() => setPedidoEmTroca(null)}
          footer={
            <>
              <button className="btn-outline" onClick={() => setPedidoEmTroca(null)}>
                Cancelar
              </button>
              <button onClick={confirmarTroca}>Solicitar troca</button>
            </>
          }
        >
          <p style={{ fontSize: '0.9rem', color: 'var(--color-muted-foreground)' }}>
            Escolha os itens e as quantidades que deseja trocar. A solicitação ficará com status EM
            TROCA até a autorização do administrador.
          </p>

          <div className="stack">
            {getExchangeableItems(pedidoEmTroca).map((item) => {
              const disponivel = item.quantidade - item.quantidadeTrocada

              return (
                <div key={item.productId} className="checkout-option">
                  <span style={{ flex: 1 }}>
                    <strong>{item.nome}</strong>
                    <span className="checkout-option__detail">
                      {disponivel} unidade(s) disponível(is) para troca ·{' '}
                      {formatBRL(item.precoUnitario)} cada
                    </span>
                  </span>

                  <input
                    type="number"
                    min={0}
                    max={disponivel}
                    value={quantidades[item.productId] ?? 0}
                    style={{ maxWidth: 90, marginBottom: 0 }}
                    onChange={(e) =>
                      setQuantidades((prev) => ({
                        ...prev,
                        [item.productId]: Math.max(0, Math.min(disponivel, Number(e.target.value))),
                      }))
                    }
                  />
                </div>
              )
            })}
          </div>

          <Feedback erros={erros} />
        </Modal>
      )}
    </div>
  )
}

export default Orders
