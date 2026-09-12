/* RF0039 / RF0040 + RN0039 / RN0040 - despacho e confirmação de entrega. */

import { useState } from 'react'
import { useSalesController } from '../../../controllers/useSalesController'
import { useSessionController } from '../../../controllers/useSessionController'
import Feedback from '../../components/Feedback'
import type { OrderStatus } from '../../../models/types'
import { getAllowedNextStatus, getStatusTone } from '../../../models/OrderModel'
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
  'CANCELADA',
]

function AdminSales() {
  const { orders, updateOrderStatusByAdmin } = useSalesController()
  const { findCustomer } = useSessionController()

  const [filtroStatus, setFiltroStatus] = useState<OrderStatus | 'TODOS'>('TODOS')
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [detalhes, setDetalhes] = useState<Record<string, boolean>>({})

  const lista = orders
    .filter((order) => filtroStatus === 'TODOS' || order.status === filtroStatus)
    .slice()
    .sort((a, b) => b.dataCriacao.localeCompare(a.dataCriacao))

  function alterarStatus(orderId: string, status: OrderStatus) {
    const resultado = updateOrderStatusByAdmin(orderId, status)
    setErros(resultado.erros)
    setSucesso(resultado.ok ? (resultado.mensagem ?? '') : '')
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

      {lista.length === 0 && (
        <p style={{ color: 'var(--color-muted-foreground)', marginTop: 'var(--space-5)' }}>
          Nenhum pedido para o filtro selecionado.
        </p>
      )}

      <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
        {lista.map((order) => {
          const proximos = getAllowedNextStatus(order.status)
          const cliente = findCustomer(order.customerId)

          return (
            <div key={order.id} className="card" style={{ maxWidth: 'none' }}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', margin: 0 }}>
                    Pedido {order.numero}
                  </p>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    {cliente?.nome ?? 'Cliente desconhecido'} · {formatDate(order.dataCriacao)}
                  </p>
                </div>
                <span className={`status-badge tracking-luxe status-badge--${getStatusTone(order.status)}`}>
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
                {proximos.length === 0 && (
                  <p
                    style={{
                      fontSize: '0.85rem',
                      color: 'var(--color-muted-foreground)',
                      margin: 0,
                    }}
                  >
                    Nenhuma ação disponível para este status.
                  </p>
                )}

                {proximos.map((status) => (
                  <button key={status} className="btn-outline" onClick={() => alterarStatus(order.id, status)}>
                    {status === 'EM TRANSPORTE' ? 'Despachar para entrega' : 'Confirmar entrega'}
                  </button>
                ))}

                <button
                  className="btn-ghost"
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
                        {item.quantidade}× {item.nome} — {formatBRL(item.precoUnitario)} (
                        {item.categorias.join(', ')})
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
                    {order.pagamento.cartoes.map((cartao) => (
                      <li key={cartao.cartaoId}>
                        {cartao.bandeira} •••• {cartao.final} — {formatBRL(cartao.valor)}
                      </li>
                    ))}
                  </ul>
                  {order.pagamento.autorizacao && (
                    <p className="eyebrow">
                      Operadora: {order.pagamento.autorizacao.mensagem} (
                      {formatDateTime(order.pagamento.autorizacao.data)})
                    </p>
                  )}

                  <p className="eyebrow tracking-luxe">Histórico</p>
                  <ul style={{ fontSize: '0.85rem' }}>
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
