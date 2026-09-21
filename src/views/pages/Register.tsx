/* RF0021 + RN0021/RN0022/RN0023/RN0026 + RNF0031/RNF0032/RNF0033. */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { customersApi } from '../../api/CustomersApi'
import { ApiError } from '../../api/http'
import AddressForm from '../components/AddressForm'
import { createEmptyAddress } from '../../models/CustomerModel'
import Feedback from '../components/Feedback'
import { GENEROS, TIPOS_TELEFONE } from '../../models/DomainData'
import { validatePasswordStrength } from '../../models/SecurityModel'
import { maskCPF, maskDDD, maskPhone } from '../../utils/masks'
import '../../index.css'

function Register() {
  const navigate = useNavigate()
  const [enviando, setEnviando] = useState(false)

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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setErros([])
    setEnviando(true)

    try {
      await customersApi.criar({
        genero,
        nome,
        dataNascimento,
        cpf,
        telefone: { tipo: tipoTelefone, ddd, numero: numeroTelefone },
        email,
        senha,
        confirmacaoSenha: confirmacao,
        enderecos: [endereco],
      })
      navigate('/entrar')
    } catch (erro) {
      const mensagem =
        erro instanceof ApiError ? erro.message : 'Não foi possível concluir o cadastro. Tente novamente.'
      setErros([mensagem])
    } finally {
      setEnviando(false)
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
            <input data-cy="register-nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>

          <div>
            <label>Gênero</label>
            <select data-cy="register-genero" value={genero} onChange={(e) => setGenero(e.target.value)} required>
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
              data-cy="register-data-nascimento"
              type="date"
              value={dataNascimento}
              onChange={(e) => setDataNascimento(e.target.value)}
              required
            />
          </div>

          <div>
            <label>CPF</label>
            <input
              data-cy="register-cpf"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(maskCPF(e.target.value))}
              required
            />
          </div>

          <div>
            <label>Tipo de telefone</label>
            <select data-cy="register-tipo-telefone" value={tipoTelefone} onChange={(e) => setTipoTelefone(e.target.value)}>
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
                data-cy="register-ddd"
                placeholder="00"
                value={ddd}
                onChange={(e) => setDdd(maskDDD(e.target.value))}
                style={{ maxWidth: 70, marginBottom: 0 }}
                required
              />
              <input
                data-cy="register-numero-telefone"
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
            <input data-cy="register-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>

        <hr />

        <p className="eyebrow tracking-luxe">Senha</p>

        <div className="checkout-subcard__grid">
          <div>
            <label>Senha</label>
            <input
              data-cy="register-senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>

          <div>
            <label>Confirmar senha</label>
            <input
              data-cy="register-confirmacao-senha"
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

        <button data-cy="register-submit" type="submit" disabled={enviando} style={{ marginTop: 'var(--space-5)' }}>
          {enviando ? 'Cadastrando...' : 'Cadastrar'}
        </button>
      </form>
    </div>
  )
}

export default Register