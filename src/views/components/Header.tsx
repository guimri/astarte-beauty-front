import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Bell, LayoutDashboard, LogOut, ShoppingBag, User } from 'lucide-react'
import { useSessionController } from '../../controllers/useSessionController'
import { useCartController } from '../../controllers/useCartController'
import { useSupportController } from '../../controllers/useSupportController'
import AstarteMark from './AstarteMark'
import { formatDateTime } from '../../utils/masks'
import './Header.css'

const nav = [
  { label: 'Produtos', to: '/produtos' },
  { label: 'Carrinho', to: '/carrinho' },
  { label: 'Pedidos', to: '/pedidos' },
]

function Header() {
  const { loggedInCustomer, logout, isAdmin } = useSessionController()
  const { quantidadeItens, minutosParaExpirar } = useCartController()
  const { notificacoes, naoLidas, markNotificationsRead } = useSupportController()
  const [painelAberto, setPainelAberto] = useState(false)

  function alternarPainel() {
    const proximo = !painelAberto
    setPainelAberto(proximo)
    if (proximo) {
      markNotificationsRead()
    }
  }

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
          {/* RF0039/RF0040/RF0042 - área administrativa restrita ao perfil admin */}
          {isAdmin && (
            <Link data-cy="header-admin-link" to="/admin/analise" className="btn-ghost site-header__icon-link" aria-label="Administração">
              <LayoutDashboard size={18} />
            </Link>
          )}

          {loggedInCustomer && (
            <div className="site-header__notifications">
              <button
                type="button"
                className="btn-ghost site-header__icon-link"
                onClick={alternarPainel}
                aria-label="Notificações"
              >
                <Bell size={18} />
                {naoLidas > 0 && <span className="site-header__badge">{naoLidas}</span>}
              </button>

              {painelAberto && (
                <div className="notification-panel">
                  <p className="eyebrow tracking-luxe" style={{ margin: 0 }}>
                    Notificações
                  </p>
                  <hr style={{ margin: 'var(--space-3) 0' }} />

                  {notificacoes.length === 0 && (
                    <p style={{ color: 'var(--color-muted-foreground)', margin: 0, fontSize: '0.85rem' }}>
                      Nenhuma notificação por aqui.
                    </p>
                  )}

                  <div className="stack">
                    {notificacoes.slice(0, 8).map((notificacao) => (
                      <div key={notificacao.id} className="notification-item">
                        <strong>{notificacao.titulo}</strong>
                        <span className="checkout-option__detail">{notificacao.mensagem}</span>
                        <span className="eyebrow">{formatDateTime(notificacao.data)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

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
            {quantidadeItens > 0 && <span className="site-header__badge">{quantidadeItens}</span>}
          </Link>
        </div>
      </div>

      {/* RN0044 - o cliente acompanha o prazo de bloqueio dos itens reservados */}
      {minutosParaExpirar != null && (
        <div className="site-header__reserva eyebrow tracking-luxe">
          Itens reservados no carrinho por mais {minutosParaExpirar} minuto(s)
        </div>
      )}
    </header>
  )
}

export default Header