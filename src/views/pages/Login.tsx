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
  const [entrando, setEntrando] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setEntrando(true)

    const resultado = await login(email, senha)

    if (resultado.ok) {
      navigate('/produtos')
    } else {
      setErros(resultado.erros)
    }
    setEntrando(false)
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

        <button data-cy="login-submit" type="submit" disabled={entrando} style={{ width: '100%', marginTop: 'var(--space-4)' }}>
          {entrando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p style={{ textAlign: 'center' }}>
        Ainda não tem uma conta? <Link to="/cadastrar">Cadastrar</Link>
      </p>

      {/* usuários internos criados pela carga de implantação do backend (RNF0013)
          e as clientes de demonstração do chatbot (RNF0044-IA), criadas pela massa
          `npm run massa:chatbot`; os demais clientes entram com o cadastro feito em /cadastrar */}
      <div className="card" style={{ marginTop: 'var(--space-5)' }}>
        <p className="eyebrow tracking-luxe">Acessos internos</p>
        <ul style={{ margin: 0, fontSize: '0.85rem' }}>
          <li>Administrador: admin@astarte.com / Admin@2026</li>
          <li>Gerente de vendas: gerente@astarte.com / Gerente@2026</li>
        </ul>

        <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-4)' }}>
          Clientes de demonstração (chatbot)
        </p>
        <ul style={{ margin: 0, fontSize: '0.85rem' }}>
          <li>Camila Rocha: camila.rocha@clientes.astarte.com / SenhaForte@123</li>
          <li>Lucas Ferreira: lucas.ferreira@clientes.astarte.com / SenhaForte@123</li>
        </ul>
      </div>
    </div>
  )
}

export default Login