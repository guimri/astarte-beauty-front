import { useApp } from "../../controllers/AppController"
import { getAllowedNextStatus, getStatusTone } from "../../models/OrderModel"

function AdminSales() {
    const { orders, customers, updateOrderStatusByAdmin } = useApp()

    function clientName(customerId: string) {
        return customers.find((customer) => customer.id === customerId)?.nome ?? 'Cliente desconhecido'
    }

    return (
        <div>
            <p className="eyebrow tracking-luxe">Gerenciar vendas eletrônicas</p>
            <h1>Vendas</h1>

            {orders.length === 0 && (
                <p style={{ color: 'var(--color-muted-foreground)', marginTop: 'var(--space-5)' }}>
                    Nenhum pedido realizado ainda.
                </p>
            )}

            <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
                {orders.map((order) => {
                    const nextStatus = getAllowedNextStatus(order.status)

                    return (
                        <div key={order.id} className="card">
                            <div className="row" style={{ justifyContent: 'space-between' }}>
                                <div>
                                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                                        Pedido #{order.id.slice(0, 8)}
                                    </p>
                                    <p className="eyebrow" style={{ margin: 0 }}>{clientName(order.customerId)}</p>
                                </div>
                                <span className={`status-badge tracking-luxe status-badge--${getStatusTone(order.status)}`}>
                                    {order.status}
                                </span>
                            </div>

                            <p className="price" style={{ margin: 'var(--space-2) 0' }}>R$ {order.total.toFixed(2)}</p>

                            {nextStatus.length === 0 && (
                                <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)' }}>
                                    Nenhuma ação disponível para este status.
                                </p>
                            )}

                            <div className="row">
                                {nextStatus.map((status) => (
                                    <button
                                        key={status}
                                        className="btn-outline"
                                        onClick={() => updateOrderStatusByAdmin(order.id, status)}
                                    >
                                        Marcar como "{status}"
                                    </button>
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