import { Link } from 'react-router-dom'

function Header() {
    return (
        <header>
            <h1>Astarte Beauty</h1>
            <nav>
                <Link to="/">Início</Link>
                {' | '}
                <Link to="/produtos">Produtos</Link>
                {' | '}
                <Link to="/carrinho">Carrinho</Link>
                {' | '}
                <Link to="/pedidos">Pedidos</Link>
                {' | '}
                <Link to="/conta">Conta</Link>
                {' | '}
                <Link to="/entrar">Entrar</Link>
                {' | '}
                <Link to="/admin">Admin</Link>

            </nav>
        </header>
    )
}

export default Header