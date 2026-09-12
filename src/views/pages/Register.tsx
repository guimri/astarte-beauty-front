/* RF0021 + RN0021/RN0022/RN0023/RN0026 + RNF0031/RNF0032/RNF0033. */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionController } from '../../controllers/useSessionController'
import AddressForm from '../components/AddressForm'
import { createEmptyAddress } from '../../models/CustomerModel'
import Feedback from '../components/Feedback'
import { GENEROS, TIPOS_TELEFONE } from '../../models/DomainData'
import { validatePasswordStrength } from '../../models/SecurityModel'
import { maskCPF, maskDDD, maskPhone } from '../../utils/masks'
import '../../index.css'

function Register() {
  const { register } = useSessionController()
  const navigate = useNavigate()

  const [nome, setNome] = useState('')
  const [genero, setGenero] = useState('')
  const [dataNascimento, setDataNascimento] = useState('')
  const [cpf, setCpf] = useState('')
  const [tipoTelefone, setTipoTelefone] = useState('Celular')
  const [ddd, setDdd] = useState('')
  const [numeroTelefone, setNumeroTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [endereco, setEndereco] = useState(createEmptyAddress(['ENTREGA', 'COBRANCA']))

  const [erros, setErros] = useState<string[]>([])

  const forcaSenha = validatePasswordStrength(senha)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setErros([])

    const resultado = register(
      {
        nome,
        genero,
        dataNascimento,
        cpf,
        telefone: { tipo: tipoTelefone, ddd, numero: numeroTelefone },
        email,
        senha,
        endereco,
      },
      confirmacao
    )

    if (resultado.ok) {
      navigate('/entrar')
    } else {
      setErros(resultado.erros)
    }
  }

  return (
    <div className="page auth-page" style={{ maxWidth: 720 }}>
      <p className="eyebrow tracking-luxe" style={{ textAlign: 'center' }}>
        Astarte
      </p>
      <h1 style={{ textAlign: 'center' }}>Criar conta</h1>

      <form onSubmit={handleSubmit} className="card auth-card">
        <p className="eyebrow tracking-luxe">Dados pessoais</p>

        <div className="checkout-subcard__grid">
          <div>
            <label>Nome</label>
            <input value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>

          <div>
            <label>Gênero</label>
            <select value={genero} onChange={(e) => setGenero(e.target.value)} required>
              <option value="">Selecione</option>
              {GENEROS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Data de nascimento</label>
            <input
              type="date"
              value={dataNascimento}
              onChange={(e) => setDataNascimento(e.target.value)}
              required
            />
          </div>

          <div>
            <label>CPF</label>
            <input
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(maskCPF(e.target.value))}
              required
            />
          </div>

          <div>
            <label>Tipo de telefone</label>
            <select value={tipoTelefone} onChange={(e) => setTipoTelefone(e.target.value)}>
              {TIPOS_TELEFONE.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>DDD e número</label>
            <div className="row">
              <input
                placeholder="00"
                value={ddd}
                onChange={(e) => setDdd(maskDDD(e.target.value))}
                style={{ maxWidth: 70, marginBottom: 0 }}
                required
              />
              <input
                placeholder="00000-0000"
                value={numeroTelefone}
                onChange={(e) => setNumeroTelefone(maskPhone(e.target.value))}
                style={{ marginBottom: 0 }}
                required
              />
            </div>
          </div>

          <div>
            <label>E-mail</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>

        <hr />

        <p className="eyebrow tracking-luxe">Senha</p>

        <div className="checkout-subcard__grid">
          <div>
            <label>Senha</label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>

          <div>
            <label>Confirmar senha</label>
            <input
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              required
            />
          </div>
        </div>

        {/* RNF0031 - requisitos de senha forte visíveis ao usuário */}
        <ul style={{ marginTop: 'var(--space-3)', fontSize: '0.8rem' }}>
          {['Ter pelo menos 8 caracteres', 'Conter ao menos uma letra maiúscula', 'Conter ao menos uma letra minúscula', 'Conter ao menos um caractere especial'].map(
            (regra) => (
              <li
                key={regra}
                style={{
                  color: senha && !forcaSenha.erros.includes(regra)
                    ? 'var(--color-success)'
                    : 'var(--color-muted-foreground)',
                }}
              >
                {regra}
              </li>
            )
          )}
        </ul>

        <hr />

        <p className="eyebrow tracking-luxe">Endereço residencial</p>
        <p className="eyebrow">
          É obrigatório ao menos um endereço de entrega e um de cobrança. O mesmo endereço pode
          cumprir os dois papéis.
        </p>

        <AddressForm value={endereco} onChange={setEndereco} />

        <Feedback erros={erros} />

        <button type="submit" style={{ marginTop: 'var(--space-5)' }}>
          Cadastrar
        </button>
      </form>
    </div>
  )
}

export default Register
