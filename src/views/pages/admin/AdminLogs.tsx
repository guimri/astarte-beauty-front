/* RNF0012 - consulta do log de transações gravado pelo backend: data, hora,
   usuário responsável e os dados alterados em cada operação de escrita. */

import { useEffect, useState } from 'react'
import { logsApi, type RemoteLogEntry } from '../../../api/supportApi'
import { mensagemDoErro } from '../../../api/http'
import Feedback from '../../components/Feedback'

/* entidades que o backend registra no log */
const ENTIDADES = [
  'Customer',
  'Endereco',
  'CreditCard',
  'Product',
  'StockEntry',
  'CartItem',
  'Order',
  'ExchangeRequest',
  'Cupom',
  'SystemParams',
  'PreferenciaCliente',
  'ChatInteracao',
  'ModeloRecomendacao',
]

function AdminLogs() {
  const [logs, setLogs] = useState<RemoteLogEntry[]>([])
  const [entidade, setEntidade] = useState('')
  const [usuario, setUsuario] = useState('')
  const [texto, setTexto] = useState('')
  const [operacao, setOperacao] = useState<RemoteLogEntry['operacao'] | ''>('')
  const [erros, setErros] = useState<string[]>([])
  const [consultando, setConsultando] = useState(false)

  function consultar(entidadeFiltro: string, usuarioFiltro: string) {
    setConsultando(true)
    logsApi
      .listar(entidadeFiltro, usuarioFiltro.trim())
      .then((lista) => {
        setLogs(lista)
        setErros([])
      })
      .catch((erro) => setErros([mensagemDoErro(erro)]))
      .finally(() => setConsultando(false))
  }

  useEffect(() => {
    logsApi
      .listar()
      .then(setLogs)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
  }, [])

  const termo = texto.trim().toLowerCase()
  const lista = logs.filter(
    (log) =>
      (!operacao || log.operacao === operacao) &&
      (!termo || `${log.descricao} ${log.dados ?? ''}`.toLowerCase().includes(termo))
  )

  return (
    <div>
      <p className="eyebrow tracking-luxe">Auditoria</p>
      <h1>Log de transações</h1>
      <p className="eyebrow">
        Toda operação de inserção ou alteração registra data, hora, usuário responsável e os dados alterados. São
        exibidos os 500 registros mais recentes que atendem ao filtro.
      </p>

      <form
        className="row"
        style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)', alignItems: 'flex-end' }}
        onSubmit={(e) => {
          e.preventDefault()
          consultar(entidade, usuario)
        }}
      >
        <div>
          <label>Entidade</label>
          <select value={entidade} onChange={(e) => setEntidade(e.target.value)} style={{ marginBottom: 0 }} data-cy="logs-entidade">
            <option value="">Todas</option>
            {ENTIDADES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Usuário (e-mail)</label>
          <input
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            placeholder="Ex.: admin@astarte.com"
            style={{ marginBottom: 0 }}
            data-cy="logs-usuario"
          />
        </div>

        <button type="submit" disabled={consultando} data-cy="logs-consultar">
          Consultar
        </button>

        <div>
          <label>Operação</label>
          <select
            value={operacao}
            onChange={(e) => setOperacao(e.target.value as RemoteLogEntry['operacao'] | '')}
            style={{ marginBottom: 0 }}
          >
            <option value="">Todas</option>
            <option value="INSERCAO">Inserção</option>
            <option value="ALTERACAO">Alteração</option>
          </select>
        </div>

        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar na descrição ou nos dados"
          style={{ maxWidth: 320, marginBottom: 0 }}
        />
      </form>

      <Feedback erros={erros} />

      <p className="eyebrow" style={{ marginTop: 'var(--space-4)' }}>
        {lista.length} registro(s)
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table className="admin-table" style={{ marginTop: 'var(--space-2)' }} data-cy="logs-tabela">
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
            {lista.map((log) => {
              const quando = new Date(log.dataHora)
              return (
                <tr key={log.id}>
                  <td>{quando.toLocaleDateString('pt-BR')}</td>
                  <td>{quando.toLocaleTimeString('pt-BR')}</td>
                  <td>{log.usuario}</td>
                  <td>{log.entidade}</td>
                  <td>
                    <span
                      className={log.operacao === 'INSERCAO' ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'}
                    >
                      {log.operacao}
                    </span>
                  </td>
                  <td>{log.descricao}</td>
                  <td style={{ maxWidth: 320, wordBreak: 'break-all', fontSize: '0.75rem' }}>{log.dados}</td>
                </tr>
              )
            })}

            {lista.length === 0 && (
              <tr>
                <td colSpan={7} style={{ color: 'var(--color-muted-foreground)' }}>
                  Nenhum registro encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminLogs
