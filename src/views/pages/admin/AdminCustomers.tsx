/* RF0024 - consulta de clientes por filtro combinado ou isolado. */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSessionController } from '../../../controllers/useSessionController'

function AdminCustomers() {
  const { searchCustomers } = useSessionController()

  const [texto, setTexto] = useState('')
  const [somenteAtivos, setSomenteAtivos] = useState(false)
  const [rankingMinimo, setRankingMinimo] = useState('')

  const lista = searchCustomers({
    texto,
    somenteAtivos,
    rankingMinimo: rankingMinimo ? Number(rankingMinimo) : null,
  })

  return (
    <div>
      <p className="eyebrow tracking-luxe">Cadastro de clientes</p>
      <h1>Clientes</h1>

      <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Nome, e-mail, CPF, código ou telefone"
          style={{ maxWidth: 340, marginBottom: 0 }}
        />

        <div>
          <label>Ranking mínimo</label>
          <input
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
            type="checkbox"
            checked={somenteAtivos}
            onChange={(e) => setSomenteAtivos(e.target.checked)}
          />
          Somente ativos
        </label>
      </div>

      <p className="eyebrow" style={{ marginTop: 'var(--space-4)' }}>
        {lista.length} cliente(s) encontrado(s)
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
          {lista.map((customer) => (
            <tr key={customer.id}>
              <td>{customer.codigo}</td>
              <td>{customer.nome}</td>
              <td>{customer.email}</td>
              <td>{customer.perfil}</td>
              <td>{customer.ranking}</td>
              <td>
                <span
                  className={
                    customer.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'
                  }
                >
                  {customer.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </td>
              <td>
                <Link to={`/admin/clientes/${customer.id}`}>Ver / Editar</Link>
              </td>
            </tr>
          ))}

          {lista.length === 0 && (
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
