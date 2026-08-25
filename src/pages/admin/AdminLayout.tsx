import { NavLink, Outlet } from 'react-router-dom'
import AstarteMark from '../../views/components/AstarteMark'
import "../../views/components/AdminLayout.css"

function AdminLayout() {
    return (
        <div className="admin-layout">
            <aside className="admin-sidebar">
                <div className="admin-sidebar__brand">
                    <AstarteMark size={18} color="var(--color-gold)" />
                    <h2>Painel Admin</h2>
                </div>

                <nav className="admin-sidebar__nav">
                    <NavLink to="/admin/produtos">Produtos</NavLink>
                    <NavLink to="/admin/clientes">Clientes</NavLink>
                    <NavLink to="/admin/estoque">Estoque</NavLink>
                    <NavLink to="/admin/vendas">Vendas</NavLink>
                    <NavLink to="/admin/trocas">Trocas</NavLink>
                    <NavLink to="/admin/analise">Análise</NavLink>
                </nav>
            </aside>
            
            <main className="admin-content">
                <Outlet />
            </main>
        </div>
    )
}

export default AdminLayout