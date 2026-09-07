import { useApp } from '../controllers/AppController'
import {
  canCancelOrder,
  canConfirmReceipt,
  canRequestExchange,
  canShipExchangeItem,
  getStatusTone,
} from '../models/OrderModel'

function Orders() {
  const {
    loggedInCustomer,
    orders,
    cancelOrder,
    confirmOrderReceipt,
    requestOrderExchange,
    shipExchangeItem,
  } = useApp()

  if (!loggedInCustomer) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Entre para ver seus pedidos</h1>
        <p>Você precisa estar logado para acompanhar suas compras.</p>
      </div>
    )
  }

  const meusPedidos = orders.filter((order) => order.customerId === loggedInCustomer.id)

  return (
    <div className="page">
      <h1>Meus pedidos</h1>

      {meusPedidos.length === 0 && (
        <p style={{ color: 'var(--color-muted-foreground)' }}>
          Você ainda não realizou compras.
        </p>
      )}

      <div className="stack">
        {meusPedidos.map((order) => (
          <div key={order.id} className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                  Pedido #{order.id.slice(0, 8)}
                </p>
                <p className="eyebrow" style={{ margin: 0 }}>
                  {new Date(order.dataCriacao).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <span className={`status-badge tracking-luxe status-badge--${getStatusTone(order.status)}`}>
                {order.status}
              </span>
            </div>

            <p className="price" style={{ margin: 'var(--space-2) 0' }}>
              R$ {order.total.toFixed(2)}
            </p>
            <p style={{ fontSize: '0.9rem' }}>
              Endereço: {order.enderecoEntrega.logradouro}, {order.enderecoEntrega.numero}
            </p>

            <ul>
              {order.itens.map((item) => (
                <li key={item.product.id}>
                  {item.product.nome} x{item.quantidade}
                </li>
              ))}
            </ul>

            <div className="row">
              {canCancelOrder(order) && (
                <button className="btn-outline" onClick={() => cancelOrder(order.id)}>
                  Cancelar pedido
                </button>
              )}

              {canConfirmReceipt(order) && (
                <button onClick={() => confirmOrderReceipt(order.id)}>
                  Confirmar recebimento
                </button>
              )}

              {canRequestExchange(order) && (
                <button className="btn-outline" onClick={() => requestOrderExchange(order.id)}>
                  Solicitar troca
                </button>
              )}

              {canShipExchangeItem(order) && (
                <button onClick={() => shipExchangeItem(order.id)}>
                  Informar despacho do item
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Orders