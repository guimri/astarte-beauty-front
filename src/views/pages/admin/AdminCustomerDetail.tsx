/* RF0022, RF0023, RF0025 (consulta de transações). Exclusão real (fora do DRS
   original, exigida pelo enunciado da entrega) fica bloqueada quando há
   pedidos vinculados ao cliente. */

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { customersApi, type RemoteCustomer } from '../../../api/CustomersApi'
import { ApiError } from '../../../api/http'
import { useSalesController } from '../../../controllers/useSalesController'
import { useAppStore } from '../../../controllers/AppStoreContext'
import { ordersApi, toOrder } from '../../../api/ordersApi'
import { exchangesApi, toExchange } from '../../../api/exchangesApi'
import Feedback from '../../components/Feedback'
import { GENEROS, TIPOS_TELEFONE } from '../../../models/DomainData'
import { getStatusTone } from '../../../models/OrderModel'
import { getExchangeTone } from '../../../models/ExchangeModel'
import { formatBRL, formatDate, maskDDD, maskPhone } from '../../../utils/masks'
import '../../components/Checkout.css'
import '../../components/Tabs.css'

type Aba = 'cadastro' | 'transacoes' | 'enderecos'

const ABAS: { id: Aba; label: string }[] = [
  { id: 'cadastro', label: 'Cadastro' },
  { id: 'transacoes', label: 'Transações' },
  { id: 'enderecos', label: 'Endereços' },
]

type CustomerFormData = {
  genero: string
  nome: string
  dataNascimento: string
  telefone: { tipo: string; ddd: string; numero: string }
  email: string
}

type CustomerFormProps = {
  customer: RemoteCustomer
  onSave: (data: CustomerFormData) => void
}

function CustomerForm({ customer, onSave }: CustomerFormProps) {
  const [nome, setNome] = useState(customer.nome)
  const [email, setEmail] = useState(customer.email)
  const [genero, setGenero] = useState(customer.genero)
  const [tipo, setTipo] = useState(customer.telefone.tipo)
  const [ddd, setDdd] = useState(customer.telefone.ddd)
  const [numero, setNumero] = useState(customer.telefone.numero)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    onSave({
      nome,
      email,
      genero,
      dataNascimento: customer.dataNascimento,
      telefone: { tipo, ddd, numero },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 'none' }}>
      <div className="checkout-subcard__grid">
        <div>
          <label>Nome</label>
          <input data-cy="cliente-nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div>
          <label>E-mail</label>
          <input data-cy="cliente-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label>Gênero</label>
          <select data-cy="cliente-genero" value={genero} onChange={(e) => setGenero(e.target.value)}>
            {GENEROS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Tipo de telefone</label>
          <select data-cy="cliente-tipo-telefone" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_TELEFONE.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>DDD</label>
          <input data-cy="cliente-ddd" value={ddd} onChange={(e) => setDdd(maskDDD(e.target.value))} />
        </div>
        <div>
          <label>Número</label>
          <input data-cy="cliente-numero-telefone" value={numero} onChange={(e) => setNumero(maskPhone(e.target.value))} />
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

      <button data-cy="cliente-salvar" type="submit" style={{ marginTop: 'var(--space-4)' }}>
        Salvar
      </button>
    </form>
  )
}

function AdminCustomerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { customerOrders, customerExchanges } = useSalesController()
  const { setOrders, setExchanges } = useAppStore()

  const [customer, setCustomer] = useState<RemoteCustomer | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [aba, setAba] = useState<Aba>('cadastro')
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)

  useEffect(() => {
    if (!id) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reseta o estado de loading antes de disparar o fetch
    setCarregando(true)
    customersApi
      .buscarPorId(id)
      .then(setCustomer)
      .catch((erro) => setErros([erro instanceof ApiError ? erro.message : 'Cliente não encontrado.']))
      .finally(() => setCarregando(false))
  }, [id])

  /* RF0025 - transações do cliente lidas do backend */
  useEffect(() => {
    if (!id) return
    Promise.all([ordersApi.listar(id), exchangesApi.listarDoCliente(id)])
      .then(([pedidosRemotos, trocasRemotas]) => {
        setOrders((prev) => [
          ...prev.filter((order) => order.customerId !== id),
          ...pedidosRemotos.map((remoto) => toOrder(remoto, id)),
        ])
        setExchanges((prev) => [...prev.filter((troca) => troca.customerId !== id), ...trocasRemotas.map(toExchange)])
      })
      .catch(() => setErros(['Não foi possível carregar as transações do cliente.']))
  }, [id, setOrders, setExchanges])

  if (carregando) {
    return <p>Carregando...</p>
  }

  if (!customer) {
    return (
      <div>
        <Feedback erros={erros} />
        <Link to="/admin/clientes">Voltar para a lista</Link>
      </div>
    )
  }

  const pedidos = customerOrders(customer.id)
  const trocas = customerExchanges(customer.id)

  async function handleSave(data: CustomerFormData) {
    if (!customer) return
    try {
      const atualizado = await customersApi.alterar(customer.id, data)
      setCustomer(atualizado)
      setErros([])
      setSucesso('Cadastro atualizado.')
    } catch (erro) {
      setSucesso('')
      setErros([erro instanceof ApiError ? erro.message : 'Não foi possível salvar as alterações.'])
    }
  }

  async function handleInativar() {
    if (!customer) return
    try {
      const atualizado = await customersApi.inativar(customer.id)
      setCustomer(atualizado)
      setErros([])
      setSucesso('Cliente inativado.')
    } catch (erro) {
      setErros([erro instanceof ApiError ? erro.message : 'Não foi possível inativar o cliente.'])
    }
  }

  async function handleExcluir() {
    if (!customer) return
    try {
      await customersApi.excluir(customer.id)
      navigate('/admin/clientes')
    } catch (erro) {
      setConfirmandoExclusao(false)
      setErros([erro instanceof ApiError ? erro.message : 'Não foi possível excluir o cliente.'])
    }
  }

  return (
    <div>
      <p className="eyebrow tracking-luxe">
        Cadastro de clientes · {customer.codigo} · ranking {customer.ranking}/100
      </p>
      <h1>{customer.nome}</h1>

      <div className="row">
        <span data-cy="cliente-status" className={customer.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'}>
          {customer.ativo ? 'Ativo' : 'Inativo'}
        </span>
        <span className="status-badge">{customer.perfil}</span>

        {customer.ativo && (
          <button data-cy="cliente-inativar" className="btn-outline" onClick={handleInativar}>
            Inativar cliente
          </button>
        )}

        {!confirmandoExclusao && (
          <button data-cy="cliente-excluir" className="btn-outline" onClick={() => setConfirmandoExclusao(true)}>
            Excluir cliente
          </button>
        )}
        {confirmandoExclusao && (
          <>
            <span style={{ fontSize: '0.85rem' }}>Confirma a exclusão definitiva?</span>
            <button data-cy="cliente-confirmar-exclusao" className="btn-outline" onClick={handleExcluir}>
              Confirmar exclusão
            </button>
            <button data-cy="cliente-cancelar-exclusao" className="btn-outline" onClick={() => setConfirmandoExclusao(false)}>
              Cancelar
            </button>
          </>
        )}
      </div>

      <div className="tabs">
        {ABAS.map((item) => (
          <button
            key={item.id}
            data-cy={`aba-${item.id}`}
            className={aba === item.id ? 'tabs__trigger tabs__trigger--active' : 'tabs__trigger'}
            onClick={() => setAba(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Feedback erros={erros} sucesso={sucesso} />

      {aba === 'cadastro' && <CustomerForm key={customer.id} customer={customer} onSave={handleSave} />}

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
                      <span className={`status-badge status-badge--${getStatusTone(order.status)}`}>{order.status}</span>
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
                      <span className={`status-badge status-badge--${getExchangeTone(troca.status)}`}>{troca.status}</span>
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
                {endereco.tipoResidencia} · {endereco.tipoLogradouro} {endereco.logradouro}, {endereco.numero} —{' '}
                {endereco.bairro}, {endereco.cidade}/{endereco.estado}, {endereco.pais} — CEP {endereco.cep}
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
    </div>
  )
}

export default AdminCustomerDetail