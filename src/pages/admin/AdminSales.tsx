import { useApp } from "../../controllers/AppController"
import { getAllowedNextStatus } from "../../models/OrderModel"

function AdminSales() {
    const { orders, customers, updateOrderStatusByAdmin } = useApp()

    function clientName(customerId: string) {
        return customers.find((customer) => customer.id === customerId) ?.nome ?? 'Cliente desconhecido'
    }

    return (
        <div>
            <h3>Gerenciar vendas</h3>

            {orders.length === 0 && <p>Nenhum pedido realizado ainda</p>}

            {orders.map((order) => {
                const nextStatus = getAllowedNextStatus(order.status)

                return (
                    <div key={order.id}>
                        <hr />
                        <p>Pedido #{order.id.slice(0, 8)} - {clientName(order.customerId)}</p>
                        <p>Status: {order.status}</p>
                        <p>Total: R$ {order.total.toFixed(2)}</p>

                        {nextStatus.map((status) => (
                            <button key={status} onClick={() => updateOrderStatusByAdmin(order.id, status)}>Marcar como "{status}</button>
                        ))}
                </div>
                )
            })}
            </div>
    )
}

export default AdminSales