import { Link } from 'react-router-dom'
import { useApp } from '../../controllers/AppController'

function AdminCustomers() {
    const { customers } = useApp()

    return (
        <div>
            <h3>Gerenciar Clientes</h3>

            {customers.length === 0 && <p>Nenhum cliente cadastrado</p>}
            
            {customers.length > 0 && (
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Nome</th>
                            <th>E-mail</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {customers.map((customer) => (
                            <tr key={customer.id}>
                                <td>{customer.nome}</td>
                                <td>{customer.email}</td>
                                <td>
                                    <span className="status-badge">
                                        {customer.ativo ? 'Ativo' : 'Inativo'}
                                    </span>
                                </td>
                                <td>
                                    <Link to={`/admin/clientes/${customer.id}`}>Ver / Editar</Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    )
}

export default AdminCustomers