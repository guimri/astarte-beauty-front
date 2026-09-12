/* RF0042 / RF0043 / RF0044 / RF0045 + RN0042 / RN0046. */

import { useState } from 'react'
import { useSalesController } from '../../../controllers/useSalesController'
import { useSessionController } from '../../../controllers/useSessionController'
import Feedback from '../../components/Feedback'
import { getExchangeTone } from '../../../models/ExchangeModel'
import { formatBRL, formatDate } from '../../../utils/masks'

function AdminExchanges() {
  const { exchanges, authorizeExchange, confirmExchangeReceipt } = useSalesController()
  const { findCustomer } = useSessionController()

  const [retornaEstoque, setRetornaEstoque] = useState<Record<string, boolean>>({})
  const [mostrarConcluidas, setMostrarConcluidas] = useState(false)
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  /* RF0043 - visualização de todos os pedidos de troca */
  const lista = exchanges
    .filter((exchange) =>
      mostrarConcluidas
        ? true
        : exchange.status === 'EM TROCA' || exchange.status === 'TROCA AUTORIZADA'
    )
    .slice()
    .sort((a, b) => b.dataSolicitacao.localeCompare(a.dataSolicitacao))

  function aplicar(resultado: { ok: boolean; erros: string[]; mensagem?: string }) {
    setErros(resultado.erros)
    setSucesso(resultado.ok ? (resultado.mensagem ?? '') : '')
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
        {lista.map((exchange) => {
          const cliente = findCustomer(exchange.customerId)

          return (
            <div key={exchange.id} className="card" style={{ maxWidth: 'none' }}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                    Troca {exchange.numero}
                  </p>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    Pedido {exchange.orderNumero} · {cliente?.nome ?? 'Cliente desconhecido'} ·{' '}
                    {formatDate(exchange.dataSolicitacao)}
                  </p>
                </div>
                <span
                  className={`status-badge tracking-luxe status-badge--${getExchangeTone(exchange.status)}`}
                >
                  {exchange.status}
                </span>
              </div>

              <ul style={{ marginTop: 'var(--space-3)', fontSize: '0.9rem' }}>
                {exchange.itens.map((item) => (
                  <li key={item.productId}>
                    {item.quantidade}× {item.nome} — {formatBRL(item.precoUnitario)}
                  </li>
                ))}
              </ul>

              <p className="price" style={{ margin: 0 }}>
                Valor da troca: {formatBRL(exchange.valor)}
              </p>
              <p className="eyebrow" style={{ margin: 0 }}>
                {exchange.compraCompleta
                  ? 'Solicitação cobre a compra inteira.'
                  : 'Solicitação parcial de itens da compra.'}
              </p>

              <div className="row" style={{ marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
                {/* RF0042 - autorização da troca */}
                {exchange.status === 'EM TROCA' && (
                  <>
                    <button onClick={() => aplicar(authorizeExchange(exchange.id, true))}>
                      Autorizar troca
                    </button>
                    <button
                      className="btn-outline"
                      onClick={() => aplicar(authorizeExchange(exchange.id, false))}
                    >
                      Negar troca
                    </button>
                  </>
                )}

                {/* RF0044 / RF0045 - recebimento dos itens e geração do cupom */}
                {exchange.status === 'TROCA AUTORIZADA' && (
                  <>
                    <label className="row" style={{ marginBottom: 0, width: 'auto' }}>
                      <input
                        type="checkbox"
                        checked={retornaEstoque[exchange.id] ?? true}
                        onChange={(e) =>
                          setRetornaEstoque((prev) => ({ ...prev, [exchange.id]: e.target.checked }))
                        }
                      />
                      Itens retornam ao estoque
                    </label>
                    <button
                      onClick={() =>
                        aplicar(
                          confirmExchangeReceipt(exchange.id, retornaEstoque[exchange.id] ?? true)
                        )
                      }
                    >
                      Confirmar recebimento e gerar cupom
                    </button>
                  </>
                )}

                {exchange.status === 'TROCADO' && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)', margin: 0 }}>
                    Troca concluída · itens {exchange.retornouEstoque ? 'retornaram' : 'não retornaram'} ao
                    estoque · cupom gerado para o cliente.
                  </p>
                )}

                {exchange.status === 'TROCA NEGADA' && (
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
