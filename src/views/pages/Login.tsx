import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSessionController } from '../../controllers/useSessionController'
import Feedback from '../components/Feedback'
import '../../index.css'

function Login() {
  const { login } = useSessionController()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erros, setErros] = useState<string[]>([])

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const resultado = login(email, senha)

    if (resultado.ok) {
      navigate('/produtos')
    } else {
      setErros(resultado.erros)
    }
  }

  return (
    <div className="page auth-page">
      <p className="eyebrow tracking-luxe" style={{ textAlign: 'center' }}>
        Astarte
      </p>
      <h1 style={{ textAlign: 'center' }}>Sua conta</h1>
      <p style={{ textAlign: 'center', color: 'var(--color-muted-foreground)' }}>
        Acompanhe pedidos, trocas e cupons Astarte.
      </p>

      <form onSubmit={handleSubmit} className="card auth-card">
        <label>Email:</label>
        <input data-cy="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Senha:</label>
        <input data-cy="login-senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />

        <Feedback erros={erros} />

        <button data-cy="login-submit" type="submit" style={{ width: '100%', marginTop: 'var(--space-4)' }}>
          Entrar
        </button>
      </form>

      <p style={{ textAlign: 'center' }}>
        Ainda não tem uma conta? <Link to="/cadastrar">Cadastrar</Link>
      </p>

      {/* acessos de demonstração do protótipo mockado */}
      <div className="card" style={{ marginTop: 'var(--space-5)' }}>
        <p className="eyebrow tracking-luxe">Acessos de demonstração</p>
        <ul style={{ margin: 0, fontSize: '0.85rem' }}>
          <li>Cliente: helena@astarte.com / Helena@2026</li>
          <li>Cliente: rafael@astarte.com / Rafael@2026</li>
          <li>Administrador: admin@astarte.com / Admin@2026</li>
          <li>Gerente de vendas: gerente@astarte.com / Gerente@2026</li>
        </ul>
      </div>
    </div>
  )
}

export default Login