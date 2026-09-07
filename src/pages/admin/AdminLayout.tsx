import { NavLink, Outlet, Link } from 'react-router-dom'
import { BarChart3, Boxes, Package, Repeat, ShoppingCart, Users, ArrowLeft } from 'lucide-react'
import '../../views/components/AdminLayout.css'

const links = [
    { to: '/admin/analise', label: 'Dashboard', icon: BarChart3 },
    { to: '/admin/produtos', label: 'Produtos', icon: Package },
    { to: '/admin/estoque', label: 'Estoque', icon: Boxes },
    { to: '/admin/vendas', label: 'Vendas', icon: ShoppingCart },
    { to: '/admin/trocas', label: 'Trocas', icon: Repeat },
    { to: '/admin/clientes', label: 'Clientes', icon: Users },
]

function AdminLayout() {
    return (
        <div className="admin-layout">
            <aside className="admin-sidebar">
                <Link to="/" className="admin-sidebar__brand tracking-luxe">
                    Astarte
                </Link>
                <p className="admin-sidebar__subtitle tracking-luxe">Administração</p>

                <nav className="admin-sidebar__nav">
                    {links.map(({ to, label, icon: Icon }) => (
                        <NavLink key={to} to={to}>
                            <Icon size={16} /> {label}
                        </NavLink>
                    ))}
                </nav>

                <Link to="/" className="admin-sidebar__back">
                    <ArrowLeft size={14} /> Voltar para a loja
                </Link>
            </aside>

            <div className="admin-mobile-nav">
                {links.map(({ to, label }) => (
                    <NavLink key={to} to={to}>
                        {label}
                    </NavLink>
                ))}
            </div>

            <main className="admin-content">
                <Outlet />
            </main>
        </div>
    )
}

export default AdminLayout