/* Controle de acesso às áreas restritas.
   O DRS atribui as operações de despacho, entrega e troca ao "usuário com
   perfil de administrador" (RF0039, RF0040, RF0042, RF0043, RF0044). */

import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useSessionController } from '../../controllers/useSessionController'
import { useAppStore } from '../../controllers/AppStoreContext'

type ProtectedRouteProps = {
  children: ReactNode
  exigeAdmin?: boolean
}

function ProtectedRoute({ children, exigeAdmin = false }: ProtectedRouteProps) {
  const { loggedInCustomer, isAdmin } = useSessionController()
  const { restaurandoSessao } = useAppStore()

  /* RNF0033 - página recarregada (F5): espera a sessão salva ser restaurada */
  if (restaurandoSessao) {
    return (
      <div className="page" style={{ textAlign: 'center' }} data-cy="sessao-restaurando">
        <p className="eyebrow tracking-luxe">Carregando sua sessão...</p>
      </div>
    )
  }

  if (!loggedInCustomer) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <p className="eyebrow tracking-luxe">Acesso restrito</p>
        <h1>Entre para continuar</h1>
        <p style={{ color: 'var(--color-muted-foreground)' }}>
          Você precisa estar autenticado para acessar esta área.
        </p>
        <Link to="/entrar">
          <button style={{ marginTop: 'var(--space-4)' }}>Acessar minha conta</button>
        </Link>
      </div>
    )
  }

  if (exigeAdmin && !isAdmin) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <p className="eyebrow tracking-luxe">Acesso restrito</p>
        <h1>Área administrativa</h1>
        <p style={{ color: 'var(--color-muted-foreground)' }}>
          Seu perfil não tem permissão para acessar a administração da loja.
        </p>
        <Link to="/">
          <button style={{ marginTop: 'var(--space-4)' }}>Voltar para a loja</button>
        </Link>
      </div>
    )
  }

  return <>{children}</>
}

export default ProtectedRoute
