import { Link } from 'react-router-dom'
import { useApp } from '../../controllers/AppController'

function AdminCustomers() {
    const { customers } = useApp()

    return (
        <div>
            <h3>Gerenciar Clientes</h3>

            {customers.length === 0 && <p>Nenhum cliente cadastrado</p>}

            <ul>
                {customers.map((customer) => (
                    <li key={customer.id}>
                        {customer.nome} - {customer.email} - {' '}
                        {customer.ativo ? 'Ativo' : 'Inativo'} - {' '}
                        <Link to={`/admin/clientes/${customer.id}`}>Ver / Editar</Link>
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default AdminCustomers