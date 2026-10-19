/* RF0039 / RF0040 + RN0039 / RN0040 - despacho e confirmação de entrega.
   As vendas vêm do backend; as transições de status são validadas na API. */

import { useEffect, useState } from 'react'
import Feedback from '../../components/Feedback'
import type { OrderStatus } from '../../../models/types'
import { getStatusTone } from '../../../models/OrderModel'
import { adminOrdersApi, toOrder, type RemoteOrder } from '../../../api/ordersApi'
import { mensagemDoErro } from '../../../api/http'
import { formatBRL, formatDate, formatDateTime } from '../../../utils/masks'

const STATUS_FILTRO: (OrderStatus | 'TODOS')[] = [
  'TODOS',
  'EM PROCESSAMENTO',
  'APROVADA',
  'REPROVADA',
  'EM TRANSPORTE',
  'ENTREGUE',
  'EM TROCA',
  'TROCA AUTORIZADA',
  'TROCADO',
]

function AdminSales() {
  const [vendas, setVendas] = useState<RemoteOrder[]>([])
  const [filtroStatus, setFiltroStatus] = useState<OrderStatus | 'TODOS'>('TODOS')
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [detalhes, setDetalhes] = useState<Record<string, boolean>>({})
  const [processando, setProcessando] = useState(false)
  const [versao, setVersao] = useState(0) // força a releitura após uma ação

  /* acompanha a validação do pagamento feita pela operadora (RN0037/RN0038) */
  useEffect(() => {
    const carregar = () =>
      adminOrdersApi
        .listar(filtroStatus === 'TODOS' ? undefined : filtroStatus)
        .then(setVendas)
        .catch((erro) => setErros([mensagemDoErro(erro)]))
    carregar()
    const timer = window.setInterval(carregar, 10000)
    return () => window.clearInterval(timer)
  }, [filtroStatus, versao])

  async function alterarStatus(acao: () => Promise<RemoteOrder>, mensagem: (numero: string) => string) {
    setProcessando(true)
    try {
      const pedido = await acao()
      setErros([])
      setSucesso(mensagem(pedido.numero))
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
      <p className="eyebrow tracking-luxe">Gerenciar vendas eletrônicas</p>
      <h1>Vendas</h1>

      <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
        <div>
          <label>Filtrar por status</label>
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as OrderStatus | 'TODOS')}
            style={{ marginBottom: 0 }}
            data-cy="vendas-filtro-status"
          >
            {STATUS_FILTRO.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Feedback erros={erros} sucesso={sucesso} />

      {vendas.length === 0 && (
        <p style={{ color: 'var(--color-muted-foreground)', marginTop: 'var(--space-5)' }}>
          Nenhum pedido para o filtro selecionado.
        </p>
      )}

      <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
        {vendas.map((remoto) => {
          const order = toOrder(remoto, remoto.clienteId)

          return (
            <div key={order.id} className="card" style={{ maxWidth: 'none' }} data-cy={`venda-${order.numero}`}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                    Pedido {order.numero}
                  </p>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    {remoto.clienteNome} · {formatDate(order.dataCriacao)}
                  </p>
                </div>
                <span
                  className={`status-badge tracking-luxe status-badge--${getStatusTone(order.status)}`}
                  data-cy="venda-status"
                >
                  {order.status}
                </span>
              </div>

              <p className="price" style={{ margin: 'var(--space-3) 0 0' }}>
                {formatBRL(order.total)}
              </p>
              <p className="eyebrow" style={{ margin: 0 }}>
                {order.itens.reduce((soma, item) => soma + item.quantidade, 0)} item(ns) · entrega em{' '}
                {order.enderecoEntrega.cidade}/{order.enderecoEntrega.estado}
              </p>

              <div className="row" style={{ marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
                {/* RF0039 / RN0039 - somente vendas APROVADAS são despachadas */}
                {order.status === 'APROVADA' && (
                  <button
                    className="btn-outline"
                    disabled={processando}
                    data-cy="venda-despachar"
                    onClick={() =>
                      alterarStatus(
                        () => adminOrdersApi.despachar(order.id),
                        (numero) => `Pedido ${numero} despachado: status EM TRANSPORTE.`
                      )
                    }
                  >
                    Despachar para entrega
                  </button>
                )}

                {/* RF0040 / RN0040 - somente vendas EM TRANSPORTE têm a entrega confirmada */}
                {order.status === 'EM TRANSPORTE' && (
                  <button
                    className="btn-outline"
                    disabled={processando}
                    data-cy="venda-confirmar-entrega"
                    onClick={() =>
                      alterarStatus(
                        () => adminOrdersApi.confirmarEntrega(order.id),
                        (numero) => `Entrega do pedido ${numero} confirmada: status ENTREGUE.`
                      )
                    }
                  >
                    Confirmar entrega
                  </button>
                )}

                {order.status !== 'APROVADA' && order.status !== 'EM TRANSPORTE' && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)', margin: 0 }}>
                    Nenhuma ação disponível para este status.
                  </p>
                )}

                <button
                  className="btn-ghost"
                  data-cy="venda-detalhes"
                  onClick={() => setDetalhes((prev) => ({ ...prev, [order.id]: !prev[order.id] }))}
                >
                  {detalhes[order.id] ? 'Ocultar detalhes' : 'Ver detalhes'}
                </button>
              </div>

              {detalhes[order.id] && (
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <hr />
                  <p className="eyebrow tracking-luxe">Itens</p>
                  <ul style={{ fontSize: '0.85rem' }}>
                    {order.itens.map((item) => (
                      <li key={item.productId}>
                        {item.quantidade}× {item.nome} — {formatBRL(item.precoUnitario)}
                        {item.quantidadeTrocada > 0 && ` (${item.quantidadeTrocada} em troca)`}
                      </li>
                    ))}
                  </ul>

                  <p className="eyebrow tracking-luxe">Pagamento</p>
                  <ul style={{ fontSize: '0.85rem' }}>
                    {order.pagamento.cupons.map((cupom) => (
                      <li key={cupom.cupomId}>
                        Cupom {cupom.codigo} — {formatBRL(cupom.valor)}
                      </li>
                    ))}
                    {order.pagamento.cartoes.map((cartao, index) => (
                      <li key={`${cartao.final}-${index}`}>
                        {cartao.bandeira} •••• {cartao.final} — {formatBRL(cartao.valor)}
                      </li>
                    ))}
                  </ul>
                  {order.pagamento.autorizacao && (
                    <p className="eyebrow" data-cy="venda-autorizacao">
                      Operadora: {order.pagamento.autorizacao.mensagem} (
                      {formatDateTime(order.pagamento.autorizacao.data)})
                    </p>
                  )}

                  <p className="eyebrow tracking-luxe">Histórico</p>
                  <ul style={{ fontSize: '0.85rem' }} data-cy="venda-historico">
                    {order.historico.map((evento, index) => (
                      <li key={`${evento.status}-${index}`}>
                        {evento.status} — {formatDateTime(evento.data)} ({evento.responsavel})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default AdminSales
