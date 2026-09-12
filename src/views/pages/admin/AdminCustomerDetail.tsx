/* RF0022, RF0023, RF0025 (consulta de transações), RN0027 (ranking). */

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSessionController } from '../../../controllers/useSessionController'
import { useSalesController } from '../../../controllers/useSalesController'
import Feedback from '../../components/Feedback'
import type { Customer } from '../../../models/types'
import { GENEROS, TIPOS_TELEFONE } from '../../../models/DomainData'
import { getStatusTone } from '../../../models/OrderModel'
import { getExchangeTone } from '../../../models/ExchangeModel'
import { formatBRL, formatDate, lastDigits, maskDDD, maskPhone } from '../../../utils/masks'
import '../../components/Checkout.css'
import '../../components/Tabs.css'

type Aba = 'cadastro' | 'transacoes' | 'enderecos' | 'cartoes' | 'cupons'

const ABAS: { id: Aba; label: string }[] = [
  { id: 'cadastro', label: 'Cadastro' },
  { id: 'transacoes', label: 'Transações' },
  { id: 'enderecos', label: 'Endereços' },
  { id: 'cartoes', label: 'Cartões' },
  { id: 'cupons', label: 'Cupons' },
]

type CustomerFormProps = {
  customer: Customer
  onSave: (data: Partial<Customer>) => void
}

/* Formulário isolado: recebe o cliente como prop e é remontado via key quando
   o cliente muda, dispensando sincronização de estado por efeito. */
function CustomerForm({ customer, onSave }: CustomerFormProps) {
  const [nome, setNome] = useState(customer.nome)
  const [email, setEmail] = useState(customer.email)
  const [genero, setGenero] = useState(customer.genero)
  const [tipo, setTipo] = useState(customer.telefone.tipo)
  const [ddd, setDdd] = useState(customer.telefone.ddd)
  const [numero, setNumero] = useState(customer.telefone.numero)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    onSave({ nome, email, genero, telefone: { tipo, ddd, numero } })
  }

  return (
    <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 'none' }}>
      <div className="checkout-subcard__grid">
        <div>
          <label>Nome</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div>
          <label>E-mail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label>Gênero</label>
          <select value={genero} onChange={(e) => setGenero(e.target.value)}>
            {GENEROS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Tipo de telefone</label>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_TELEFONE.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>DDD</label>
          <input value={ddd} onChange={(e) => setDdd(maskDDD(e.target.value))} />
        </div>
        <div>
          <label>Número</label>
          <input value={numero} onChange={(e) => setNumero(maskPhone(e.target.value))} />
        </div>
        <div>
          <label>CPF (não editável)</label>
          <input value={customer.cpf} disabled />
        </div>
        <div>
          <label>Data de nascimento (não editável)</label>
          <input value={formatDate(customer.dataNascimento)} disabled />
        </div>
      </div>

      <button type="submit" style={{ marginTop: 'var(--space-4)' }}>
        Salvar
      </button>
    </form>
  )
}

function AdminCustomerDetail() {
  const { id } = useParams()
  const { findCustomer, updateCustomer, toggleCustomerActive } = useSessionController()
  const { customerOrders, customerExchanges } = useSalesController()

  const customer = findCustomer(id)

  const [aba, setAba] = useState<Aba>('cadastro')
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  if (!customer) {
    return (
      <div>
        <p>Cliente não encontrado.</p>
        <Link to="/admin/clientes">Voltar para a lista</Link>
      </div>
    )
  }

  const pedidos = customerOrders(customer.id)
  const trocas = customerExchanges(customer.id)

  return (
    <div>
      <p className="eyebrow tracking-luxe">
        Cadastro de clientes · {customer.codigo} · ranking {customer.ranking}/100
      </p>
      <h1>{customer.nome}</h1>

      <div className="row">
        <span
          className={customer.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'}
        >
          {customer.ativo ? 'Ativo' : 'Inativo'}
        </span>
        <span className="status-badge">{customer.perfil}</span>
        <button
          className="btn-outline"
          onClick={() => {
            const resultado = toggleCustomerActive(customer.id)
            setSucesso(resultado.mensagem ?? '')
            setErros(resultado.erros)
          }}
        >
          {customer.ativo ? 'Inativar cliente' : 'Ativar cliente'}
        </button>
      </div>

      <div className="tabs">
        {ABAS.map((item) => (
          <button
            key={item.id}
            className={aba === item.id ? 'tabs__trigger tabs__trigger--active' : 'tabs__trigger'}
            onClick={() => setAba(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Feedback erros={erros} sucesso={sucesso} />

      {aba === 'cadastro' && (
        <CustomerForm
          key={customer.id}
          customer={customer}
          onSave={(data) => {
            const resultado = updateCustomer(customer.id, data)
            setErros(resultado.erros)
            setSucesso(resultado.ok ? 'Cadastro atualizado.' : '')
          }}
        />
      )}

      {/* RF0025 - consulta de todas as transações já realizadas pelo cliente */}
      {aba === 'transacoes' && (
        <div>
          <h4>Compras</h4>
          {pedidos.length === 0 && <p>Nenhuma compra registrada.</p>}

          {pedidos.length > 0 && (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Data</th>
                  <th>Itens</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((order) => (
                  <tr key={order.id}>
                    <td>{order.numero}</td>
                    <td>{formatDate(order.dataCriacao)}</td>
                    <td>
                      {order.itens.map((item) => (
                        <div key={item.productId} style={{ fontSize: '0.85rem' }}>
                          {item.quantidade}× {item.nome}
                        </div>
                      ))}
                    </td>
                    <td className="price">{formatBRL(order.total)}</td>
                    <td>
                      <span className={`status-badge status-badge--${getStatusTone(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 style={{ marginTop: 'var(--space-6)' }}>Trocas</h4>
          {trocas.length === 0 && <p>Nenhum pedido de troca registrado.</p>}

          {trocas.length > 0 && (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Troca</th>
                  <th>Pedido</th>
                  <th>Data</th>
                  <th>Valor</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {trocas.map((troca) => (
                  <tr key={troca.id}>
                    <td>{troca.numero}</td>
                    <td>{troca.orderNumero}</td>
                    <td>{formatDate(troca.dataSolicitacao)}</td>
                    <td className="price">{formatBRL(troca.valor)}</td>
                    <td>
                      <span className={`status-badge status-badge--${getExchangeTone(troca.status)}`}>
                        {troca.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {aba === 'enderecos' && (
        <div className="stack">
          {customer.enderecos.map((endereco) => (
            <div key={endereco.id} className="card" style={{ maxWidth: 'none' }}>
              <strong>{endereco.nomeEndereco}</strong>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                {endereco.tipoResidencia} · {endereco.tipoLogradouro} {endereco.logradouro},{' '}
                {endereco.numero} — {endereco.bairro}, {endereco.cidade}/{endereco.estado},{' '}
                {endereco.pais} — CEP {endereco.cep}
              </p>
              <div className="row" style={{ marginTop: 'var(--space-2)' }}>
                {endereco.tipos.map((tipo) => (
                  <span key={tipo} className="status-badge status-badge--muted">
                    {tipo === 'ENTREGA' ? 'Entrega' : 'Cobrança'}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {aba === 'cartoes' && (
        <div className="stack">
          {customer.cartoes.length === 0 && <p>Nenhum cartão cadastrado.</p>}
          {customer.cartoes.map((cartao) => (
            <div key={cartao.id} className="card" style={{ maxWidth: 'none' }}>
              <strong>
                {cartao.bandeira} •••• {lastDigits(cartao.numero)}
              </strong>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>{cartao.nomeTitular}</p>
              {cartao.preferencial && <span className="status-badge status-badge--gold">Preferencial</span>}
            </div>
          ))}
        </div>
      )}

      {aba === 'cupons' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Tipo</th>
              <th>Valor</th>
              <th>Validade</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {customer.cupons.map((cupom) => (
              <tr key={cupom.id}>
                <td>{cupom.codigo}</td>
                <td>{cupom.tipo}</td>
                <td className="price">{formatBRL(cupom.valor)}</td>
                <td>{formatDate(cupom.validade)}</td>
                <td>{cupom.usado ? 'Utilizado' : 'Disponível'}</td>
              </tr>
            ))}
            {customer.cupons.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: 'var(--color-muted-foreground)' }}>
                  Nenhum cupom para este cliente.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default AdminCustomerDetail
