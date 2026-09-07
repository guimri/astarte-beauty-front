import { Link, NavLink } from 'react-router-dom'
import { ShoppingBag, User, LogOut, LayoutDashboard } from 'lucide-react'
import { useApp } from '../../controllers/AppController'
import AstarteMark from './AstarteMark'
import './Header.css'


const nav = [
  { label: 'Produtos', to: '/produtos' },
  { label: 'Carrinho', to: '/carrinho' },
  { label: 'Pedidos', to: '/pedidos' },
]

function Header() {

    const { loggedInCustomer, logout, cart } = useApp()

    const cartCount = cart.reduce((soma, item) => soma + item.quantidade, 0)

    return (
        <header className="site-header">
            <div className="site-header__bar">
                <Link to="/" className="site-header__brand tracking-luxe">
                    <AstarteMark size={22} color="var(--color-gold)" />
                    <span>Astarte</span>
                </Link>

                <nav className="site-header__nav tracking-luxe">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="site-header__actions">
          <Link to="/admin" className="btn-ghost site-header__icon-link" aria-label="Admin">
            <LayoutDashboard size={18} />
          </Link>

          <Link
            to={loggedInCustomer ? '/conta' : '/entrar'}
            className="btn-ghost site-header__icon-link"
            aria-label="Minha conta"
          >
            <User size={18} />
          </Link>

          {loggedInCustomer && (
            <button className="btn-ghost site-header__icon-link" onClick={logout} aria-label="Sair">
              <LogOut size={18} />
            </button>
          )}

          <Link to="/carrinho" className="btn-ghost site-header__icon-link" aria-label="Carrinho">
            <ShoppingBag size={18} />
            {cartCount > 0 && <span className="site-header__badge">{cartCount}</span>}
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Header