import { Link } from 'react-router-dom'

function Login() {
    return (
        <div>
            <h2>Entrar</h2>
            <p>Form login aqui</p>
            <p>
                Ainda não tem uma conta? <Link to="/cadastrar">Cadastrar</Link>
            </p>
        </div>
    )
}

export default Login