import { useApp } from '../controllers/AppController'
import { canCancelOrder, canConfirmReceipt, canRequestExchange, canShipExchangeItem } from '../models/OrderModel'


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
            <div className='page'>
                <h2>Meus pedidos</h2>
                <p>Você precisa estar logado para ver seus pedidos</p>
            </div>
        )
    }

    const myOrders = orders.filter((order) => order.customerId === loggedInCustomer.id)

    return (
        <div className='page'>
            <h2>Meus pedidos</h2>

            {myOrders.length === 0 && <p>Você ainda não fez nenhum pedido</p>}


            <div className='stack'>
                {myOrders.map((order) => (
                    <div key={order.id} className='card'>
                        <div className='row' style={{ justifyContent: 'space-between' }}>
                            <strong>Pedido #{order.id.slice(0, 8)}</strong>
                            <span className='status-badge'>{order.status}</span>
                        </div>

                        <p className='price' style={{ margin: 'var(--space-2) 0' }}>R$ {order.total.toFixed(2)}</p>
                        <p style={{ fontSize: '0.9rem' }}>Endereço: {order.enderecoEntrega.logradouro}, {order.enderecoEntrega.numero}</p>

                        <ul>
                            {order.itens.map((item) => (
                                <li key={item.product.id}>
                                    {item.product.nome} x {item.quantidade}
                                </li>
                            ))}
                        </ul>

                        <div className='row'>
                            {canCancelOrder(order) && (
                                <button onClick={() => cancelOrder(order.id)}>Cancelar pedido</button>
                            )}

                            {canConfirmReceipt(order) && (
                                <button onClick={() => confirmOrderReceipt(order.id)}>Confirmar recebimentos</button>
                            )}

                            {canRequestExchange(order) && (
                                <button className='btn-outline' onClick={() => requestOrderExchange(order.id)}>Solicitar troca</button>
                            )}

                            {canShipExchangeItem(order) && (
                                <button onClick={() => shipExchangeItem(order.id)}>Informar despacho do item</button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default Orders