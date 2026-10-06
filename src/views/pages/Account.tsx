/* RF0022, RF0026, RF0027, RF0028, RNF0034 e preferências para o motor de
   recomendação (RNF0044-IA). */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, Trash2 } from 'lucide-react'
import { useSessionController } from '../../controllers/useSessionController'
import { useSupportController } from '../../controllers/useSupportController'
import AddressForm from '../components/AddressForm'
import CardForm from '../components/CardForm'
import { createEmptyAddress, createEmptyCard } from '../../models/CustomerModel'
import Feedback from '../components/Feedback'
import type { Address } from '../../models/types'
import { CATEGORIAS, GENEROS, INDICACOES_USO, TIPOS_TELEFONE } from '../../models/DomainData'
import { formatBRL, formatDate, lastDigits, maskDDD, maskPhone } from '../../utils/masks'
import '../components/Tabs.css'
import '../components/Checkout.css'

type Aba = 'dados' | 'senha' | 'enderecos' | 'cartoes' | 'cupons' | 'preferencias'

const ABAS: { id: Aba; label: string }[] = [
  { id: 'dados', label: 'Dados' },
  { id: 'senha', label: 'Senha' },
  { id: 'enderecos', label: 'Endereços' },
  { id: 'cartoes', label: 'Cartões' },
  { id: 'cupons', label: 'Cupons' },
  { id: 'preferencias', label: 'Preferências' },
]

function Account() {
  const {
    loggedInCustomer,
    updateCustomer,
    changePassword,
    addAddress,
    updateAddress,
    removeAddress,
    addCard,
    setPreferredCard,
    removeCard,
    refreshProfile,
  } = useSessionController()
  const { preferencias, togglePreferencia } = useSupportController()

  const [aba, setAba] = useState<Aba>('dados')
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  const [editandoDados, setEditandoDados] = useState(false)
  const [form, setForm] = useState({ nome: '', email: '', genero: '', tipo: '', ddd: '', numero: '' })

  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')

  const [enderecoEmEdicao, setEnderecoEmEdicao] = useState<Address | null>(null)
  const [novoCartao, setNovoCartao] = useState(createEmptyCard())
  const [formCartaoAberto, setFormCartaoAberto] = useState(false)

  /* o perfil (endereços, cartões e cupons) é sempre relido do backend ao abrir a conta */
  useEffect(() => {
    refreshProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!loggedInCustomer) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Entre para acessar seu perfil</h1>
        <Link to="/entrar">
          <button style={{ marginTop: 'var(--space-4)' }}>Acessar minha conta</button>
        </Link>
      </div>
    )
  }

  function limparMensagens() {
    setErros([])
    setSucesso('')
  }

  function iniciarEdicao() {
    limparMensagens()
    setForm({
      nome: loggedInCustomer!.nome,
      email: loggedInCustomer!.email,
      genero: loggedInCustomer!.genero,
      tipo: loggedInCustomer!.telefone.tipo,
      ddd: loggedInCustomer!.telefone.ddd,
      numero: loggedInCustomer!.telefone.numero,
    })
    setEditandoDados(true)
  }

  async function salvarDados(event: React.FormEvent) {
    event.preventDefault()
    limparMensagens()

    const resultado = await updateCustomer(loggedInCustomer!.id, {
      nome: form.nome,
      email: form.email,
      genero: form.genero,
      telefone: { tipo: form.tipo, ddd: form.ddd, numero: form.numero },
    })

    setErros(resultado.erros)
    setSucesso(resultado.ok ? 'Dados cadastrais atualizados.' : '')
    setEditandoDados(!resultado.ok)
  }

  async function salvarSenha(event: React.FormEvent) {
    event.preventDefault()
    limparMensagens()

    const resultado = await changePassword(loggedInCustomer!.id, senhaAtual, novaSenha, confirmacao)
    setErros(resultado.erros)

    if (resultado.ok) {
      setSucesso(resultado.mensagem ?? '')
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmacao('')
    }
  }

  async function salvarEndereco(event: React.FormEvent) {
    event.preventDefault()
    limparMensagens()

    const existente = loggedInCustomer!.enderecos.some((item) => item.id === enderecoEmEdicao!.id)
    const resultado = await (existente
      ? updateAddress(loggedInCustomer!.id, enderecoEmEdicao!)
      : addAddress(loggedInCustomer!.id, enderecoEmEdicao!))

    setErros(resultado.erros)

    if (resultado.ok) {
      setSucesso(resultado.mensagem ?? '')
      setEnderecoEmEdicao(null)
    }
  }

  async function salvarCartao(event: React.FormEvent) {
    event.preventDefault()
    limparMensagens()

    const resultado = await addCard(loggedInCustomer!.id, novoCartao)
    setErros(resultado.erros)

    if (resultado.ok) {
      setSucesso(resultado.mensagem ?? '')
      setNovoCartao(createEmptyCard())
      setFormCartaoAberto(false)
    }
  }

  /* a API devolve apenas os cupons do cliente ainda não usados e dentro da validade */
  const cuponsDisponiveis = loggedInCustomer.cupons

  return (
    <div className="page">
      <p className="eyebrow tracking-luxe">Minha conta · {loggedInCustomer.codigo}</p>
      <h1>{loggedInCustomer.nome}</h1>
      <p className="eyebrow">
        Ranking de cliente: {loggedInCustomer.ranking}/100 · Perfil: {loggedInCustomer.perfil}
      </p>

      <div className="tabs">
        {ABAS.map((item) => (
          <button
            key={item.id}
            data-cy={`conta-aba-${item.id}`}
            className={aba === item.id ? 'tabs__trigger tabs__trigger--active' : 'tabs__trigger'}
            onClick={() => {
              setAba(item.id)
              limparMensagens()
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Feedback erros={erros} sucesso={sucesso} />

      {aba === 'dados' && (
        <div className="card" style={{ maxWidth: 560, marginTop: 'var(--space-4)' }}>
          {!editandoDados ? (
            <>
              <p style={{ margin: 0 }}>{loggedInCustomer.nome}</p>
              <p style={{ margin: 0 }}>{loggedInCustomer.email}</p>
              <p style={{ margin: 0 }}>CPF: {loggedInCustomer.cpf}</p>
              <p style={{ margin: 0 }}>
                Telefone: {loggedInCustomer.telefone.tipo} ({loggedInCustomer.telefone.ddd}){' '}
                {loggedInCustomer.telefone.numero}
              </p>
              <p style={{ margin: 0 }}>Gênero: {loggedInCustomer.genero}</p>
              <p style={{ margin: 0 }}>
                Nascimento: {formatDate(loggedInCustomer.dataNascimento)}
              </p>

              <button className="btn-outline" onClick={iniciarEdicao} style={{ marginTop: 'var(--space-4)' }}>
                Editar dados
              </button>
            </>
          ) : (
            <form onSubmit={salvarDados} style={{ maxWidth: 'none' }}>
              <div className="checkout-subcard__grid">
                <div>
                  <label>Nome</label>
                  <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
                </div>
                <div>
                  <label>E-mail</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Gênero</label>
                  <select value={form.genero} onChange={(e) => setForm({ ...form, genero: e.target.value })}>
                    {GENEROS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Tipo de telefone</label>
                  <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                    {TIPOS_TELEFONE.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {tipo}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>DDD</label>
                  <input value={form.ddd} onChange={(e) => setForm({ ...form, ddd: maskDDD(e.target.value) })} />
                </div>
                <div>
                  <label>Número</label>
                  <input
                    value={form.numero}
                    onChange={(e) => setForm({ ...form, numero: maskPhone(e.target.value) })}
                  />
                </div>
              </div>

              <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                <button type="submit">Salvar</button>
                <button type="button" className="btn-ghost" onClick={() => setEditandoDados(false)}>
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* RF0028 - alteração apenas de senha */}
      {aba === 'senha' && (
        <form onSubmit={salvarSenha} className="card" style={{ maxWidth: 460, marginTop: 'var(--space-4)' }}>
          <label>Senha atual</label>
          <input type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} required />

          <label>Nova senha</label>
          <input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} required />

          <label>Confirmar nova senha</label>
          <input
            type="password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            required
          />

          <p className="eyebrow" style={{ marginTop: 'var(--space-2)' }}>
            Mínimo de 8 caracteres, com maiúsculas, minúsculas e caracteres especiais.
          </p>

          <button type="submit" style={{ marginTop: 'var(--space-3)' }}>
            Alterar senha
          </button>
        </form>
      )}

      {/* RF0026 + RNF0034 - endereços gerenciados sem editar os demais dados */}
      {aba === 'enderecos' && (
        <div style={{ marginTop: 'var(--space-4)' }}>
          <div className="stack">
            {loggedInCustomer.enderecos.map((endereco) => (
              <div key={endereco.id} className="card" style={{ maxWidth: 'none' }} data-cy="conta-endereco">
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{endereco.nomeEndereco}</strong>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      {endereco.tipoLogradouro} {endereco.logradouro}, {endereco.numero} —{' '}
                      {endereco.bairro}, {endereco.cidade}/{endereco.estado} — CEP {endereco.cep}
                    </p>
                    <div className="row" style={{ marginTop: 'var(--space-2)' }}>
                      {endereco.tipos.map((tipo) => (
                        <span key={tipo} className="status-badge status-badge--muted">
                          {tipo === 'ENTREGA' ? 'Entrega' : 'Cobrança'}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="row">
                    <button
                      className="btn-ghost"
                      onClick={() => {
                        limparMensagens()
                        setEnderecoEmEdicao(endereco)
                      }}
                    >
                      Editar
                    </button>
                    <button
                      className="btn-ghost"
                      onClick={async () => {
                        limparMensagens()
                        const resultado = await removeAddress(loggedInCustomer.id, endereco.id)
                        setErros(resultado.erros)
                        setSucesso(resultado.ok ? (resultado.mensagem ?? '') : '')
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!enderecoEmEdicao ? (
            <button
              className="btn-outline"
              style={{ marginTop: 'var(--space-4)' }}
              onClick={() => {
                limparMensagens()
                setEnderecoEmEdicao(createEmptyAddress(['ENTREGA']))
              }}
            >
              Novo endereço
            </button>
          ) : (
            <form onSubmit={salvarEndereco} className="checkout-subcard">
              <p className="eyebrow tracking-luxe">Endereço</p>
              <AddressForm value={enderecoEmEdicao} onChange={setEnderecoEmEdicao} />
              <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                <button type="submit">Salvar endereço</button>
                <button type="button" className="btn-ghost" onClick={() => setEnderecoEmEdicao(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* RF0027 - cartões com indicação de preferencial */}
      {aba === 'cartoes' && (
        <div style={{ marginTop: 'var(--space-4)' }}>
          <div className="stack">
            {loggedInCustomer.cartoes.length === 0 && <p>Nenhum cartão cadastrado.</p>}

            {loggedInCustomer.cartoes.map((cartao) => (
              <div key={cartao.id} className="card" style={{ maxWidth: 'none' }} data-cy="conta-cartao">
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div>
                    <strong>
                      {cartao.bandeira} •••• {lastDigits(cartao.numero)}
                    </strong>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      {cartao.nomeTitular} · validade {cartao.validade}
                    </p>
                    {cartao.preferencial && (
                      <span className="status-badge status-badge--gold">Preferencial</span>
                    )}
                  </div>

                  <div className="row">
                    {!cartao.preferencial && (
                      <button
                        className="btn-ghost"
                        onClick={async () => {
                          limparMensagens()
                          const resultado = await setPreferredCard(loggedInCustomer.id, cartao.id)
                          setErros(resultado.erros)
                          setSucesso(resultado.mensagem ?? '')
                        }}
                      >
                        <Star size={14} /> Tornar preferencial
                      </button>
                    )}
                    <button
                      className="btn-ghost"
                      onClick={async () => {
                        limparMensagens()
                        const resultado = await removeCard(loggedInCustomer.id, cartao.id)
                        setErros(resultado.erros)
                        setSucesso(resultado.mensagem ?? '')
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!formCartaoAberto ? (
            <button
              className="btn-outline"
              style={{ marginTop: 'var(--space-4)' }}
              onClick={() => {
                limparMensagens()
                setFormCartaoAberto(true)
              }}
            >
              Novo cartão
            </button>
          ) : (
            <form onSubmit={salvarCartao} className="checkout-subcard">
              <p className="eyebrow tracking-luxe">Novo cartão</p>
              <CardForm value={novoCartao} onChange={setNovoCartao} />
              <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                <button type="submit">Salvar cartão</button>
                <button type="button" className="btn-ghost" onClick={() => setFormCartaoAberto(false)}>
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {aba === 'cupons' && (
        <div style={{ marginTop: 'var(--space-4)' }}>
          <h4>Disponíveis</h4>
          {cuponsDisponiveis.length === 0 && <p>Nenhum cupom disponível.</p>}
          <ul>
            {cuponsDisponiveis.map((cupom) => (
              <li key={cupom.id} data-cy={`conta-cupom-${cupom.codigo}`}>
                <strong>{cupom.codigo}</strong> — cupom de{' '}
                {cupom.tipo === 'TROCA' ? 'troca' : 'promoção'} —{' '}
                <span className="price">{formatBRL(cupom.valor)}</span> · válido até{' '}
                {formatDate(cupom.validade)}
              </li>
            ))}
          </ul>

        </div>
      )}

      {/* RNF0044-IA - preferências declaradas alimentam a recomendação */}
      {aba === 'preferencias' && (
        <div className="card" style={{ maxWidth: 'none', marginTop: 'var(--space-4)' }}>
          <p className="eyebrow tracking-luxe">Preferências para recomendação</p>
          <p style={{ color: 'var(--color-muted-foreground)', fontSize: '0.9rem' }}>
            Selecione categorias e indicações de uso. Elas são combinadas com o seu histórico de
            compras e com o seu feedback no assistente para personalizar as sugestões.
          </p>

          <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-4)' }}>
            Categorias
          </p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {CATEGORIAS.map((categoria) => (
              <button
                key={categoria}
                className={preferencias.includes(categoria) ? '' : 'btn-outline'}
                onClick={() => togglePreferencia(categoria)}
              >
                {categoria}
              </button>
            ))}
          </div>

          <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-5)' }}>
            Indicação de uso
          </p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {INDICACOES_USO.map((indicacao) => (
              <button
                key={indicacao}
                className={preferencias.includes(indicacao) ? '' : 'btn-outline'}
                onClick={() => togglePreferencia(indicacao)}
              >
                {indicacao}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Account
