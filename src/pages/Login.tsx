import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../controllers/AppController'
import { useState } from 'react'

function Login() {
    const { login } = useApp()
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [senha, setSenha] = useState('')
    const [error, setError] = useState('')

    function handleSubmit (event: React.FormEvent) {
        event.preventDefault()

        const success = login(email, senha)

        if (success) {
            navigate('/produtos')
        } else {
            setError('Email ou senha inválidos')
        }
    }

    return (
        <div className='page'>
            <h2>Entrar</h2>

            <form onSubmit={handleSubmit} className='card'>
                    <label>Email:</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />


                    <label>Senha:</label>
                    <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />

                {error && <p style={{ color: 'red' }}>{error}</p>}

                <button type="submit">Entrar</button>
            </form>
            
            <p>
                Ainda não tem uma conta? <Link to="/cadastrar">Cadastrar</Link>
            </p>
        </div>
    )
}

export default Login