import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../controllers/AppController.tsx'
import { maskPhone, maskCPF } from '../utils/masks.ts'
import '../index.css'

function Register() {
    const { addCustomer } = useApp()
    const navigate = useNavigate()

    const [nome, setNome] = useState('')
    const [email, setEmail] = useState('')
    const [senha, setSenha] = useState('')
    const [genero, setGenero] = useState('')
    const [dataNascimento, setDataNascimento] = useState('')
    const [cpf, setCpf] = useState('')
    const [numero, setNumero] = useState('')

    function handleSubmit(event: React.FormEvent) {
        event.preventDefault()

        addCustomer({
            id: crypto.randomUUID(),
            nome,
            genero,
            dataNascimento,
            cpf,
            telefone: {numero},
            email,
            senha,
            enderecos: [],
            cartoes: [],
            cupons: [],
            ativo: true
        })

        navigate('/entrar')
    }

    return (
        <div className="page auth-page">
            <p className="eyebrow tracking-luxe" style={{ textAlign: 'center' }}>Astarte</p>
            <h1 style={{ textAlign: 'center' }}>Criar conta</h1>
            <form onSubmit={handleSubmit} className="card auth-card">
                <div>
                    <label>Nome:</label>
                    <input placeholder="Insira seu nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
                </div>

                <div>
                    <label>Gênero:</label>
                    <select value={genero} onChange={(e) => setGenero(e.target.value)} required>
                        <option value="" disabled>Selecione</option>
                        <option value="masculino">Masculino</option>
                        <option value="feminino">Feminino</option>
                        <option value="outro">Outro</option>
                    </select>
                </div>

                <div>
                    <label>Data de Nascimento:</label>
                    <input placeholder="Selecione sua data de nascimento" type="date" value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} required />
                </div>

                <div>
                    <label>CPF:</label>
                    <input placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(maskCPF(e.target.value))} required />
                </div>

                <div>
                    <label>Telefone:</label>
                    <input placeholder="(00) 00000-0000" value={numero} onChange={(e) => setNumero(maskPhone(e.target.value))} required />
                </div>

                <div>
                    <label>Email:</label>
                    <input placeholder="Insira seu email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>

                <div>
                    <label>Senha:</label>
                    <input placeholder="Insira sua senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
                </div>

                <button type="submit">Cadastrar</button>
            </form>
        </div>
    )

}

export default Register