import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../controllers/AppController'
import { useState } from 'react'
import '../index.css'

function Login() {
  const { login } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const success = login(email, senha)

    if (success) {
      navigate('/produtos')
    } else {
      setError('Email ou senha inválidos')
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
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Senha:</label>
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
        />

        {error && <p className="error-text">{error}</p>}

        <button type="submit" style={{ width: '100%' }}>
          Entrar
        </button>
      </form>

      <p style={{ textAlign: 'center' }}>
        Ainda não tem uma conta? <Link to="/cadastrar">Cadastrar</Link>
      </p>
    </div>
  )
}

export default Login