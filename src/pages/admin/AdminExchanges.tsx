import { useState } from 'react'
import { useApp } from '../../controllers/AppController'
import { getStatusTone } from '../../models/OrderModel'

const STATUS_DE_TROCA = [
    'TROCA SOLICITADA',
    'TROCA ACEITA',
    'ITEM ENVIADO',
    'ITEM RECEBIDO',
    'TROCA PROCESSADA',
]

function AdminExchanges() {
    const { orders, customers, updateOrderStatusByAdmin, completeExchange } = useApp()
    const [retornaEstoque, setRetornaEstoque] = useState<Record<string, boolean>>({})

    const pedidosEmTroca = orders.filter((order) => STATUS_DE_TROCA.includes(order.status))

    function nomeDoCliente(customerId: string) {
        return customers.find((customer) => customer.id === customerId)?.nome ?? 'Cliente desconhecido'
    }

    return (
        <div>
            <p className="eyebrow tracking-luxe">Pós-venda</p>
            <h1>Trocas</h1>

            {pedidosEmTroca.length === 0 && (
                <p style={{ marginTop: 'var(--space-5)', color: 'var(--color-muted-foreground)' }}>
                    Nenhum pedido em processo de troca no momento.
                </p>
            )}

            <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
                {pedidosEmTroca.map((order) => (
                    <div key={order.id} className="card">
                        <div className="row" style={{ justifyContent: 'space-between' }}>
                            <div>
                                <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                                    Pedido #{order.id.slice(0, 8)}
                                </p>
                                <p className="eyebrow" style={{ margin: 0 }}>{nomeDoCliente(order.customerId)}</p>
                            </div>
                            <span className={`status-badge tracking-luxe status-badge--${getStatusTone(order.status)}`}>
                                {order.status}
                            </span>
                        </div>

                        <ul style={{ marginTop: 'var(--space-3)' }}>
                            {order.itens.map((item) => (
                                <li key={item.product.id}>
                                    {item.quantidade}× {item.product.nome}
                                </li>
                            ))}
                        </ul>

                        <div className="row" style={{ marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
                            {order.status === 'TROCA SOLICITADA' && (
                                <>
                                    <button onClick={() => updateOrderStatusByAdmin(order.id, 'TROCA ACEITA')}>
                                        Aceitar troca
                                    </button>
                                    <button
                                        className="btn-outline"
                                        onClick={() => updateOrderStatusByAdmin(order.id, 'TROCA NEGADA')}
                                    >
                                        Negar troca
                                    </button>
                                </>
                            )}

                            {order.status === 'TROCA ACEITA' && (
                                <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)' }}>
                                    Aguardando o cliente despachar o item.
                                </p>
                            )}

                            {order.status === 'ITEM ENVIADO' && (
                                <button onClick={() => updateOrderStatusByAdmin(order.id, 'ITEM RECEBIDO')}>
                                    Confirmar recebimento do item
                                </button>
                            )}

                            {order.status === 'ITEM RECEBIDO' && (
                                <>
                                    <label className="row" style={{ marginBottom: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={retornaEstoque[order.id] ?? true}
                                            onChange={(e) =>
                                                setRetornaEstoque((prev) => ({ ...prev, [order.id]: e.target.checked }))
                                            }
                                        />
                                        Itens retornam ao estoque
                                    </label>
                                    <button
                                        onClick={() =>
                                            completeExchange(order.id, retornaEstoque[order.id] ?? true)
                                        }
                                    >
                                        Processar troca e gerar cupom
                                    </button>
                                </>
                            )}

                            {order.status === 'TROCA PROCESSADA' && (
                                <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)' }}>
                                    Troca concluída — cupom gerado para o cliente.
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default AdminExchanges