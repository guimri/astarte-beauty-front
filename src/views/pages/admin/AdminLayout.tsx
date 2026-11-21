import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  Bot,
  FileClock,
  Package,
  Repeat,
  Settings,
  ShoppingCart,
  Users,
} from 'lucide-react'
import { useSessionController } from '../../../controllers/useSessionController'
import '../../components/AdminLayout.css'

const LINKS = [
  { to: '/admin/analise', label: 'Análise de vendas', icon: BarChart3 },
  { to: '/admin/produtos', label: 'Produtos', icon: Package },
  { to: '/admin/estoque', label: 'Estoque', icon: Boxes },
  { to: '/admin/vendas', label: 'Vendas', icon: ShoppingCart },
  { to: '/admin/trocas', label: 'Trocas', icon: Repeat },
  { to: '/admin/clientes', label: 'Clientes', icon: Users },
  { to: '/admin/recomendacao', label: 'Recomendação (IA)', icon: Bot },
  { to: '/admin/parametros', label: 'Parâmetros', icon: Settings },
  { to: '/admin/logs', label: 'Logs', icon: FileClock },
]

function AdminLayout() {
  const { loggedInCustomer } = useSessionController()
  /* RF0055 - a análise de vendas é exclusiva do perfil administrador */
  const links = LINKS.filter(({ to }) => to !== '/admin/analise' || loggedInCustomer?.perfil === 'ADMINISTRADOR')

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-sidebar__brand tracking-luxe">
          Astarte
        </Link>
        <p className="admin-sidebar__subtitle tracking-luxe">
          {loggedInCustomer?.perfil === 'GERENTE' ? 'Gerência de vendas' : 'Administração'}
        </p>

        <nav className="admin-sidebar__nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} data-cy={`admin-nav-${to.replace('/admin/', '')}`}>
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