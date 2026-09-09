import { useState } from 'react'
import { useApp } from '../../controllers/AppController'
import Modal from '../../views/components/Modal'
import type { Product } from '../../models/types'

const CATEGORIAS = ['Maquiagem', 'Skincare', 'Haircare', 'Perfumes']

function emptyProduct(): Product {
    return {
        id: crypto.randomUUID(),
        nome: '',
        marca: '',
        categoria: CATEGORIAS[0],
        preco: 0,
        estoque: 0,
        ativo: true,
    }
}

function AdminProducts() {
    const { products, addProduct, updateProduct, toggleProductActive, runAutoInactivation } = useApp()

    const [filtro, setFiltro] = useState('')
    const [modalAberto, setOpenedModal] = useState(false)
    const [editandoId, setEditandoId] = useState<string | null>(null)
    const [form, setForm] = useState<Product>(emptyProduct())
    const [mensagem, setMensagem] = useState('')

    const lista = products.filter((product) =>
        `${product.nome} ${product.marca} ${product.categoria}`
            .toLowerCase()
            .includes(filtro.toLowerCase())
    )

    function openNew() {
        setForm(emptyProduct())
        setEditandoId(null)
        setOpenedModal(true)
    }

    function openEdition(product: Product) {
        setForm(product)
        setEditandoId(product.id)
        setOpenedModal(true)
    }

    function save() {
        if (!form.nome.trim() || !form.marca.trim()) {
            return
        }

        if (editandoId) {
            updateProduct(editandoId, form)
        } else {
            addProduct(form)
        }

        setOpenedModal(false)
    }

    function handleAutoInactivation() {
        const afetados = runAutoInactivation(60)
        setMensagem(
            afetados > 0
                ? `${afetados} produto(s) inativado(s) automaticamente.`
                : 'Nenhum produto atende ao critério de inativação automática.'
        )
    }

    return (
        <div>
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                    <p className="eyebrow tracking-luxe">Cadastro</p>
                    <h1>Produtos</h1>
                </div>
                <div className="row">
                    <button className="btn-outline" onClick={handleAutoInactivation}>
                        Inativação automática
                    </button>
                    <button onClick={openNew}>Novo produto</button>
                </div>
            </div>

            {mensagem && <p className="success-text">{mensagem}</p>}

            <input
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="Filtrar por nome, marca ou categoria"
                style={{ maxWidth: 340, marginTop: 'var(--space-5)' }}
            />

            <table className="admin-table" style={{ marginTop: 'var(--space-4)' }}>
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th>Categoria</th>
                        <th>Preço</th>
                        <th>Estoque</th>
                        <th>Status</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {lista.map((product) => (
                        <tr key={product.id}>
                            <td>
                                <strong>{product.nome}</strong>
                                <p className="eyebrow" style={{ margin: 0 }}>{product.marca}</p>
                            </td>
                            <td>{product.categoria}</td>
                            <td className="price">R$ {product.preco.toFixed(2)}</td>
                            <td style={product.estoque === 0 ? { color: 'var(--color-danger)' } : undefined}>
                                {product.estoque}
                            </td>
                            <td>
                                <span
                                    className={
                                        product.ativo
                                            ? 'status-badge status-badge--teal'
                                            : 'status-badge status-badge--muted'
                                    }
                                >
                                    {product.ativo ? 'Ativo' : 'Inativo'}
                                </span>
                            </td>
                            <td>
                                <button className="btn-ghost" onClick={() => openEdition(product)}>
                                    Editar
                                </button>
                                <button className="btn-ghost" onClick={() => toggleProductActive(product.id)}>
                                    {product.ativo ? 'Inativar' : 'Ativar'}
                                </button>
                            </td>
                        </tr>
                    ))}

                    {lista.length === 0 && (
                        <tr>
                            <td colSpan={6} style={{ color: 'var(--color-muted-foreground)' }}>
                                Nenhum produto encontrado para "{filtro}".
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>

            {modalAberto && (
                <Modal
                    title={editandoId ? 'Editar produto' : 'Novo produto'}
                    onClose={() => setOpenedModal(false)}
                    footer={
                        <>
                            <button className="btn-outline" onClick={() => setOpenedModal(false)}>
                                Cancelar
                            </button>
                            <button onClick={save}>Salvar produto</button>
                        </>
                    }
                >
                    <div className="stack">
                        <div>
                            <label>Nome</label>
                            <input
                                value={form.nome}
                                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                                style={{ maxWidth: 'none' }}
                            />
                        </div>

                        <div>
                            <label>Marca</label>
                            <input
                                value={form.marca}
                                onChange={(e) => setForm({ ...form, marca: e.target.value })}
                                style={{ maxWidth: 'none' }}
                            />
                        </div>

                        <div>
                            <label>Categoria</label>
                            <select
                                value={form.categoria}
                                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                                style={{ maxWidth: 'none' }}
                            >
                                {CATEGORIAS.map((categoria) => (
                                    <option key={categoria} value={categoria}>
                                        {categoria}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="row">
                            <div style={{ flex: 1 }}>
                                <label>Preço</label>
                                <input
                                    type="number"
                                    value={form.preco}
                                    onChange={(e) => setForm({ ...form, preco: Number(e.target.value) })}
                                    style={{ maxWidth: 'none' }}
                                />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label>Estoque</label>
                                <input
                                    type="number"
                                    value={form.estoque}
                                    onChange={(e) => setForm({ ...form, estoque: Number(e.target.value) })}
                                    style={{ maxWidth: 'none' }}
                                />
                            </div>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    )
}

export default AdminProducts