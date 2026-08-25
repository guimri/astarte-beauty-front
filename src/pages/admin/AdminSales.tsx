import { useApp } from "../../controllers/AppController"
import { getAllowedNextStatus } from "../../models/OrderModel"

function AdminSales() {
    const { orders, customers, updateOrderStatusByAdmin } = useApp()

    function clientName(customerId: string) {
        return customers.find((customer) => customer.id === customerId)?.nome ?? 'Cliente desconhecido'
    }

    return (
        <div>
            <h3>Gerenciar vendas</h3>

            {orders.length === 0 && <p>Nenhum pedido realizado ainda</p>}

            <div className="stack">
                {orders.map((order) => {
                    const nextStatus = getAllowedNextStatus(order.status)

                    return (
                        <div key={order.id} className="card">
                            <div className="row" style={{ justifyContent: 'space-between' }}>
                                <strong>Pedido #{order.id.slice(0, 8)} - {clientName(order.customerId)}</strong>
                                <span className="status-badge">{order.status}</span>
                            </div>

                            <p className="price" style={{ margin: 'var(--space-2) 0' }}>R$ {order.total.toFixed(2)}</p>

                            {nextStatus.length === 0 && (
                                <p style={{ fontSize: '0.85rem', color: '#8c8071' }}>
                                    Nenhuma ação disponível para este status.
                                </p>
                            )}

                            <div className="row">
                                {nextStatus.map((status) => (
                                    <button key={status} className="btn-outline" onClick={() => updateOrderStatusByAdmin(order.id, status)}>Marcar como "{status}"</button>
                                ))}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default AdminSales