/* RF0024 - consulta de clientes por filtro combinado ou isolado. */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { customersApi, type RemoteCustomer } from '../../../api/CustomersApi'
import { ApiError } from '../../../api/http'

function AdminCustomers() {
  const [nome, setNome] = useState('')
  const [somenteAtivos, setSomenteAtivos] = useState(false)
  const [rankingMinimo, setRankingMinimo] = useState('')

  const [lista, setLista] = useState<RemoteCustomer[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let cancelado = false
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reseta o estado de loading antes de disparar o fetch
    setCarregando(true)
    setErro('')

    customersApi
      .buscar({ nome: nome || undefined, ativo: somenteAtivos ? true : undefined })
      .then((resultado) => {
        if (!cancelado) setLista(resultado)
      })
      .catch((erroCapturado) => {
        if (!cancelado) {
          setErro(erroCapturado instanceof ApiError ? erroCapturado.message : 'Não foi possível carregar os clientes.')
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })

    return () => {
      cancelado = true
    }
  }, [nome, somenteAtivos])

  const listaFiltrada = rankingMinimo
    ? lista.filter((customer) => customer.ranking >= Number(rankingMinimo))
    : lista

  return (
    <div>
      <p className="eyebrow tracking-luxe">Cadastro de clientes</p>
      <h1>Clientes</h1>

      <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
        <input
          data-cy="admin-clientes-busca-nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Buscar por nome"
          style={{ maxWidth: 340, marginBottom: 0 }}
        />

        <div>
          <label>Ranking mínimo</label>
          <input
            data-cy="admin-clientes-ranking-minimo"
            type="number"
            min={0}
            max={100}
            value={rankingMinimo}
            onChange={(e) => setRankingMinimo(e.target.value)}
            style={{ maxWidth: 140, marginBottom: 0 }}
          />
        </div>

        <label className="row" style={{ marginBottom: 0, width: 'auto' }}>
          <input
            data-cy="admin-clientes-somente-ativos"
            type="checkbox"
            checked={somenteAtivos}
            onChange={(e) => setSomenteAtivos(e.target.checked)}
          />
          Somente ativos
        </label>
      </div>

      {erro && <p style={{ color: 'var(--color-danger)' }}>{erro}</p>}

      <p data-cy="admin-clientes-contagem" className="eyebrow" style={{ marginTop: 'var(--space-4)' }}>
        {carregando ? 'Carregando...' : `${listaFiltrada.length} cliente(s) encontrado(s)`}
      </p>

      <table className="admin-table" style={{ marginTop: 'var(--space-2)' }}>
        <thead>
          <tr>
            <th>Código</th>
            <th>Nome</th>
            <th>E-mail</th>
            <th>Perfil</th>
            <th>Ranking</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {listaFiltrada.map((customer) => (
            <tr key={customer.id} data-cy="admin-clientes-linha">
              <td>{customer.codigo}</td>
              <td>{customer.nome}</td>
              <td>{customer.email}</td>
              <td>{customer.perfil}</td>
              <td>{customer.ranking}</td>
              <td>
                <span className={customer.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'}>
                  {customer.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </td>
              <td>
                <Link data-cy={`admin-cliente-link-${customer.id}`} to={`/admin/clientes/${customer.id}`}>
                  Ver / Editar
                </Link>
              </td>
            </tr>
          ))}

          {!carregando && listaFiltrada.length === 0 && (
            <tr>
              <td colSpan={7} style={{ color: 'var(--color-muted-foreground)' }}>
                Nenhum cliente encontrado para os filtros informados.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default AdminCustomers