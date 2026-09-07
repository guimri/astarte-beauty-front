import { Link } from 'react-router-dom'
import './Footer.css'

const CATEGORIAS = ['Maquiagem', 'Skincare', 'Haircare', 'Perfumes']

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__bar">
        <div className="site-footer__brand">
          <p className="site-footer__logo tracking-luxe">Astarte</p>
          <p className="site-footer__blurb">
            Beleza autoral em edições limitadas. Maquiagem, skincare, haircare e perfumaria
            desenvolvidos com fórmulas veganas.
          </p>
        </div>

        <div>
          <p className="tracking-luxe site-footer__heading">Loja</p>
          <ul className="site-footer__list">
            {CATEGORIAS.map((categoria) => (
              <li key={categoria}>
                <Link to={`/produtos?categoria=${categoria}`}>{categoria}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="tracking-luxe site-footer__heading">Conta</p>
          <ul className="site-footer__list">
            <li><Link to="/entrar">Entrar</Link></li>
            <li><Link to="/conta">Meu perfil</Link></li>
            <li><Link to="/pedidos">Meus pedidos</Link></li>
            <li><Link to="/admin">Área administrativa</Link></li>
          </ul>
        </div>
      </div>

      <div className="site-footer__bottom">
        © 2026 Astarte Beauty — projeto acadêmico fictício.
      </div>
    </footer>
  )
}

export default Footer