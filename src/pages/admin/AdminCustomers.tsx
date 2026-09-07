import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useApp } from '../../controllers/AppController'

function AdminCustomers() {
    const { customers } = useApp()
    const [filtro, setFiltro] = useState('')

    const lista = customers.filter((customer) =>
        `${customer.nome} ${customer.email} ${customer.cpf}`
            .toLowerCase()
            .includes(filtro.toLowerCase())
    )

    return (
        <div>
            <p className="eyebrow tracking-luxe">Cadastro de clientes</p>
            <h1>Clientes</h1>

            <input
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="Filtrar por nome, e-mail ou CPF"
                style={{ maxWidth: 340, marginTop: 'var(--space-5)' }}
            />

            {customers.length === 0 && <p style={{ marginTop: 'var(--space-4)' }}>Nenhum cliente cadastrado</p>}

            {customers.length > 0 && (
                <table className="admin-table" style={{ marginTop: 'var(--space-4)' }}>
                    <thead>
                        <tr>
                            <th>Nome</th>
                            <th>E-mail</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {lista.map((customer) => (
                            <tr key={customer.id}>
                                <td>{customer.nome}</td>
                                <td>{customer.email}</td>
                                <td>
                                    <span className={customer.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'}>
                                        {customer.ativo ? 'Ativo' : 'Inativo'}
                                    </span>
                                </td>
                                <td>
                                    <Link to={`/admin/clientes/${customer.id}`}>Ver / Editar</Link>
                                </td>
                            </tr>
                        ))}

                        {lista.length === 0 && (
                            <tr>
                                <td colSpan={4} style={{ color: 'var(--color-muted-foreground)' }}>
                                    Nenhum cliente encontrado para "{filtro}".
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            )}
        </div>
    )
}

export default AdminCustomers