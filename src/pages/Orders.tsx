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
            <div>
                <h2>Meus pedidos</h2>
                <p>Você precisa estar logado para ver seus pedidos</p>
            </div>
        )
    }

    const myOrders = orders.filter((order) => order.customerId === loggedInCustomer.id)
    
    return (
        <div>
            <h2>Meus pedidos</h2>

        {myOrders.length === 0 && <p>Você ainda não fez nenhum pedido</p>}

        {myOrders.map((order) => (
            <div key={order.id}>
                <hr />
                <p>Pedido #{order.id.slice(0,8)}</p>
                <p>Status: {order.status}</p>
                <p>Total: R$ {order.total.toFixed(2)}</p>
                <p>Endereço: {order.enderecoEntrega.logradouro}, {order.enderecoEntrega.numero}</p>

                <ul>
                    {order.itens.map((item) => (
                        <li key={item.product.id}>
                            {item.product.nome} x {item.quantidade}
                        </li>
                    ))}
                </ul>

                {canCancelOrder(order) && (
                    <button onClick={() => cancelOrder(order.id)}>Cancelar pedido</button>
                )}

                {canConfirmReceipt(order) && (
                    <button onClick={() => confirmOrderReceipt(order.id)}>Confirmar recebimentos</button>
                )}

                {canRequestExchange(order) && (
                    <button onClick={() => requestOrderExchange(order.id)}>Solicitar troca</button>
                )}

                {canShipExchangeItem(order) && (
                    <button onClick={() => shipExchangeItem(order.id)}>Informar despacho do item</button>
                )}
            </div>
        ))}
        </div>
    )
}

export default Orders