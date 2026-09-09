import { useState } from 'react'
import { useApp } from '../../controllers/AppController'

function AdminStock() {
    const { products, addStockEntry } = useApp()
    const [produtoId, setProdutoId] = useState(products[0]?.id ?? '')
    const [quantidade, setQuantidade] = useState(1)
    const [mensagem, setMensagem] = useState('')

    function handleSubmit(event: React.FormEvent) {
        event.preventDefault()
        setMensagem('')

        if (!produtoId) {
            setMensagem('Cadastre um produto antes de registrar entrada em estoque.')
            return
        }

        if (quantidade <= 0) {
            setMensagem('A quantidade de entrada deve ser maior que zero.')
            return
        }

        addStockEntry(produtoId, quantidade)
        setMensagem('Entrada registrada com sucesso.')
        setQuantidade(1)
    }

    return (
        <div>
            <p className="eyebrow tracking-luxe">Controle</p>
            <h1>Estoque</h1>

            <form
                onSubmit={handleSubmit}
                className="card"
                style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}
            >
                <p className="eyebrow tracking-luxe">Nova entrada em estoque</p>

                <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-4)' }}>
                    <div>
                        <label>Produto</label>
                        <select
                            value={produtoId}
                            onChange={(e) => setProdutoId(e.target.value)}
                            style={{ marginBottom: 0 }}
                        >
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.nome}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label>Quantidade</label>
                        <input
                            type="number"
                            min={1}
                            value={quantidade}
                            onChange={(e) => setQuantidade(Number(e.target.value))}
                            style={{ marginBottom: 0, maxWidth: 120 }}
                        />
                    </div>

                    <button type="submit" style={{ alignSelf: 'flex-end' }}>
                        Registrar entrada
                    </button>
                </div>

                {mensagem && <p className="success-text" style={{ marginTop: 'var(--space-3)' }}>{mensagem}</p>}
            </form>

            <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none', padding: 0 }}>
                <p className="eyebrow tracking-luxe" style={{ padding: 'var(--space-4)', margin: 0 }}>
                    Posição de estoque
                </p>
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Produto</th>
                            <th>Quantidade</th>
                            <th>Preço</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map((product) => (
                            <tr key={product.id}>
                                <td>{product.nome}</td>
                                <td style={product.estoque === 0 ? { color: 'var(--color-danger)' } : undefined}>
                                    {product.estoque}
                                </td>
                                <td className="price">R$ {product.preco.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export default AdminStock