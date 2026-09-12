/* RNF0012 - consulta do log de transações: data, hora, usuário responsável e
   os dados alterados em cada operação de escrita. */

import { useState } from 'react'
import { useSupportController } from '../../../controllers/useSupportController'
import type { LogEntry } from '../../../models/types'

function AdminLogs() {
  const { searchLogs, entidadesLog } = useSupportController()

  const [texto, setTexto] = useState('')
  const [entidade, setEntidade] = useState('')
  const [operacao, setOperacao] = useState<LogEntry['operacao'] | ''>('')

  const lista = searchLogs({ texto, entidade, operacao })

  return (
    <div>
      <p className="eyebrow tracking-luxe">Auditoria</p>
      <h1>Log de transações</h1>
      <p className="eyebrow">
        Toda operação de inserção ou alteração registra data, hora, usuário responsável e os dados
        alterados.
      </p>

      <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar por usuário, descrição ou dados"
          style={{ maxWidth: 320, marginBottom: 0 }}
        />

        <div>
          <label>Entidade</label>
          <select value={entidade} onChange={(e) => setEntidade(e.target.value)} style={{ marginBottom: 0 }}>
            <option value="">Todas</option>
            {entidadesLog.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Operação</label>
          <select
            value={operacao}
            onChange={(e) => setOperacao(e.target.value as LogEntry['operacao'] | '')}
            style={{ marginBottom: 0 }}
          >
            <option value="">Todas</option>
            <option value="INSERCAO">Inserção</option>
            <option value="ALTERACAO">Alteração</option>
          </select>
        </div>
      </div>

      <p className="eyebrow" style={{ marginTop: 'var(--space-4)' }}>
        {lista.length} registro(s)
      </p>

      <table className="admin-table" style={{ marginTop: 'var(--space-2)' }}>
        <thead>
          <tr>
            <th>Data</th>
            <th>Hora</th>
            <th>Usuário</th>
            <th>Entidade</th>
            <th>Operação</th>
            <th>Descrição</th>
            <th>Dados alterados</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((log) => (
            <tr key={log.id}>
              <td>{log.data}</td>
              <td>{log.hora}</td>
              <td>{log.usuario}</td>
              <td>{log.entidade}</td>
              <td>
                <span
                  className={
                    log.operacao === 'INSERCAO'
                      ? 'status-badge status-badge--teal'
                      : 'status-badge status-badge--muted'
                  }
                >
                  {log.operacao}
                </span>
              </td>
              <td>{log.descricao}</td>
              <td style={{ maxWidth: 320, wordBreak: 'break-all', fontSize: '0.75rem' }}>{log.dados}</td>
            </tr>
          ))}

          {lista.length === 0 && (
            <tr>
              <td colSpan={7} style={{ color: 'var(--color-muted-foreground)' }}>
                Nenhuma operação registrada ainda nesta sessão.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default AdminLogs
