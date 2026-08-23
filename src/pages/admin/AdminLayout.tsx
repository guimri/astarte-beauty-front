import {Link, Outlet} from 'react-router-dom'

function AdminLayout() {
    return (
        <div>
            <h2>Painel Admin</h2>
            <nav>
                <Link to="/admin/produtos">Produtos</Link>
                {' | '}
                <Link to="/admin/clientes">Clientes</Link>
                {' | '}
                <Link to="/admin/estoque">estoque</Link>
                {' | '}
                <Link to="/admin/vendas">Vendas</Link>
                {' | '}
                <Link to="/admin/trocas">Trocas</Link>
                {' | '}
                <Link to="/admin/analise">Análises</Link>
            </nav>
            <hr />
            <Outlet />
        </div>
    )
}

export default AdminLayout