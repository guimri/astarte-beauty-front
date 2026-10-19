/* RF0042 / RF0043 / RF0044 / RF0045 + RN0042 / RN0046.
   As trocas vêm do backend; autorização, recebimento e geração do cupom são
   feitos na API. */

import { useEffect, useState } from 'react'
import Feedback from '../../components/Feedback'
import { getExchangeTone } from '../../../models/ExchangeModel'
import { exchangesApi, toExchangeStatus, type RemoteExchange } from '../../../api/exchangesApi'
import { mensagemDoErro } from '../../../api/http'
import { formatBRL, formatDate } from '../../../utils/masks'

function AdminExchanges() {
  const [trocas, setTrocas] = useState<RemoteExchange[]>([])
  const [retornaEstoque, setRetornaEstoque] = useState<Record<string, boolean>>({})
  const [mostrarConcluidas, setMostrarConcluidas] = useState(false)
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [processando, setProcessando] = useState(false)
  const [versao, setVersao] = useState(0) // força a releitura após uma ação

  useEffect(() => {
    const carregar = () =>
      exchangesApi
        .listar()
        .then(setTrocas)
        .catch((erro) => setErros([mensagemDoErro(erro)]))
    carregar()
    const timer = window.setInterval(carregar, 10000)
    return () => window.clearInterval(timer)
  }, [versao])

  /* RF0043 - visualização de todos os pedidos de troca */
  const lista = trocas.filter(
    (troca) => mostrarConcluidas || troca.status === 'EM_TROCA' || troca.status === 'TROCA_AUTORIZADA'
  )

  async function executar(acao: () => Promise<RemoteExchange>, mensagem: (troca: RemoteExchange) => string) {
    setProcessando(true)
    try {
      const troca = await acao()
      setErros([])
      setSucesso(mensagem(troca))
      setVersao((v) => v + 1)
    } catch (erro) {
      setSucesso('')
      setErros([mensagemDoErro(erro)])
    } finally {
      setProcessando(false)
    }
  }

  return (
    <div>
      <p className="eyebrow tracking-luxe">Pós-venda</p>
      <h1>Trocas</h1>

      <label className="row" style={{ marginTop: 'var(--space-4)', marginBottom: 0, width: 'auto' }}>
        <input
          type="checkbox"
          checked={mostrarConcluidas}
          onChange={(e) => setMostrarConcluidas(e.target.checked)}
          data-cy="trocas-mostrar-concluidas"
        />
        Mostrar também trocas concluídas e negadas
      </label>

      <Feedback erros={erros} sucesso={sucesso} />

      {lista.length === 0 && (
        <p style={{ marginTop: 'var(--space-5)', color: 'var(--color-muted-foreground)' }}>
          Nenhum pedido de troca em processo no momento.
        </p>
      )}

      <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
        {lista.map((troca) => {
          const status = toExchangeStatus(troca.status)

          return (
            <div key={troca.id} className="card" style={{ maxWidth: 'none' }} data-cy={`admin-troca-${troca.numero}`}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                    Troca {troca.numero}
                  </p>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    Pedido {troca.pedidoNumero} · {troca.clienteNome} · {formatDate(troca.dataSolicitacao)}
                  </p>
                </div>
                <span
                  className={`status-badge tracking-luxe status-badge--${getExchangeTone(status)}`}
                  data-cy="admin-troca-status"
                >
                  {status}
                </span>
              </div>

              <ul style={{ marginTop: 'var(--space-3)', fontSize: '0.9rem' }}>
                {troca.itens.map((item) => (
                  <li key={item.productId}>
                    {item.quantidade}× {item.nome} — {formatBRL(item.precoUnitario)}
                  </li>
                ))}
              </ul>

              <p className="price" style={{ margin: 0 }} data-cy="admin-troca-valor">
                Valor da troca: {formatBRL(troca.valor)}
              </p>
              <p className="eyebrow" style={{ margin: 0 }}>
                {troca.compraCompleta
                  ? 'Solicitação cobre a compra inteira.'
                  : 'Solicitação parcial de itens da compra.'}
              </p>

              <div className="row" style={{ marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
                {/* RF0042 - autorização da troca */}
                {status === 'EM TROCA' && (
                  <>
                    <button
                      disabled={processando}
                      data-cy="admin-troca-autorizar"
                      onClick={() =>
                        executar(
                          () => exchangesApi.avaliar(troca.id, true),
                          (t) => `Troca ${t.numero} autorizada. O cliente foi notificado.`
                        )
                      }
                    >
                      Autorizar troca
                    </button>
                    <button
                      className="btn-outline"
                      disabled={processando}
                      data-cy="admin-troca-negar"
                      onClick={() =>
                        executar(
                          () => exchangesApi.avaliar(troca.id, false),
                          (t) => `Troca ${t.numero} negada. O cliente foi notificado.`
                        )
                      }
                    >
                      Negar troca
                    </button>
                  </>
                )}

                {/* RF0044 / RF0045 - recebimento dos itens e geração do cupom */}
                {status === 'TROCA AUTORIZADA' && (
                  <>
                    <label className="row" style={{ marginBottom: 0, width: 'auto' }}>
                      <input
                        type="checkbox"
                        checked={retornaEstoque[troca.id] ?? true}
                        data-cy="admin-troca-retorna-estoque"
                        onChange={(e) => setRetornaEstoque((prev) => ({ ...prev, [troca.id]: e.target.checked }))}
                      />
                      Itens retornam ao estoque
                    </label>
                    <button
                      disabled={processando}
                      data-cy="admin-troca-receber"
                      onClick={() =>
                        executar(
                          () => exchangesApi.confirmarRecebimento(troca.id, retornaEstoque[troca.id] ?? true),
                          (t) =>
                            `Recebimento da troca ${t.numero} confirmado. Cupom ${t.cupomGerado?.codigo ?? ''} de ${formatBRL(t.valor)} gerado para o cliente.`
                        )
                      }
                    >
                      Confirmar recebimento e gerar cupom
                    </button>
                  </>
                )}

                {status === 'TROCADO' && (
                  <p
                    style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)', margin: 0 }}
                    data-cy="admin-troca-concluida"
                  >
                    Troca concluída · itens {troca.retornouEstoque ? 'retornaram' : 'não retornaram'} ao estoque ·
                    cupom {troca.cupomGerado?.codigo} gerado para o cliente.
                  </p>
                )}

                {status === 'TROCA NEGADA' && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)', margin: 0 }}>
                    Troca negada. O cliente foi notificado.
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default AdminExchanges
