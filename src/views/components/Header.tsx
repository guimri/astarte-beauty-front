import { Link, NavLink } from 'react-router-dom'
import { useApp } from '../../controllers/AppController'
import AstarteMark from './AstarteMark'
import './Header.css'


function Header() {

    const { loggedInCustomer, logout } = useApp()

    return (
        <header className="site-header">
            <div className="site-header__bar">
                <Link to="/" className="site-header__brand">
                    <AstarteMark size={22} color="var(--color-gold)" />
                    <span>Astarte Beauty</span>
                </Link>

                <nav className="site-header__nav">
                    <NavLink to="/produtos">Produtos</NavLink>
                    <NavLink to="/carrinho">Carrinho</NavLink>
                    <NavLink to="/pedidos">Pedidos</NavLink>
                    <NavLink to="/conta">Conta</NavLink>
                    <NavLink to="/admin">Admin</NavLink>
                </nav>

                <div className="site-header__account">
                    {loggedInCustomer ? (
                        <>
                            <span>Olá, {loggedInCustomer.nome}</span>
                            <button className='btn-outline' onClick={logout}>Sair</button>
                        </>
                        ) : (
                            <Link to="/entrar" className='site-header__login'>Entrar</Link>
                        )
                    }
                </div>
            </div>
        </header>
    )
}

export default Header