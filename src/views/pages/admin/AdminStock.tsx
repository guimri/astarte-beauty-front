/* RF0051 + RN0050 / RN0051 / RN0061 / RN0062 / RNF0064. */

import { useState } from 'react'
import { useCatalogController } from '../../../controllers/useCatalogController'
import Feedback from '../../components/Feedback'
import { FORNECEDORES, findFornecedor, findGrupoPrecificacao } from '../../../models/DomainData'
import { getAvailableStock } from '../../../models/ProductModel'
import { formatBRL, formatDate } from '../../../utils/masks'
import '../../components/Checkout.css'

function AdminStock() {
  const { products, stockEntries, registerStockEntry } = useCatalogController()

  const [productId, setProductId] = useState('')
  const [quantidade, setQuantidade] = useState(1)
  const [valorCusto, setValorCusto] = useState('')
  const [fornecedorId, setFornecedorId] = useState('')
  const [dataEntrada, setDataEntrada] = useState(new Date().toISOString().slice(0, 10))

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  const produtoSelecionado = products.find((product) => product.id === productId)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setErros([])
    setSucesso('')

    const resultado = registerStockEntry({
      productId,
      quantidade,
      valorCusto: Number(valorCusto),
      fornecedorId,
      dataEntrada,
    })

    setErros(resultado.erros)

    if (resultado.ok) {
      setSucesso(resultado.mensagem ?? '')
      setQuantidade(1)
      setValorCusto('')
    }
  }

  return (
    <div>
      <p className="eyebrow tracking-luxe">Controle</p>
      <h1>Estoque</h1>

      <form onSubmit={handleSubmit} className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}>
        <p className="eyebrow tracking-luxe">Nova entrada em estoque</p>

        <div className="checkout-subcard__grid">
          <div>
            <label>Produto</label>
            <select value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Selecione</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.codigo} — {product.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Quantidade</label>
            <input
              type="number"
              min={1}
              value={quantidade}
              onChange={(e) => setQuantidade(Number(e.target.value))}
            />
          </div>

          <div>
            <label>Valor de custo (unitário)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={valorCusto}
              onChange={(e) => setValorCusto(e.target.value)}
            />
          </div>

          <div>
            <label>Fornecedor</label>
            <select value={fornecedorId} onChange={(e) => setFornecedorId(e.target.value)}>
              <option value="">Selecione</option>
              {FORNECEDORES.map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>
                  {fornecedor.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Data de entrada</label>
            <input type="date" value={dataEntrada} onChange={(e) => setDataEntrada(e.target.value)} />
          </div>
        </div>

        {/* RN0051 - custos diferentes: o valor de venda considera o maior custo */}
        {produtoSelecionado && (
          <p className="eyebrow" style={{ marginTop: 'var(--space-3)' }}>
            Custo atual do produto: {formatBRL(produtoSelecionado.custo)} · grupo{' '}
            {findGrupoPrecificacao(produtoSelecionado.grupoPrecificacaoId)?.nome} · preço atual{' '}
            {formatBRL(produtoSelecionado.preco)}. Se o novo custo for maior, todos os itens passam a
            valer o preço recalculado.
          </p>
        )}

        <Feedback erros={erros} sucesso={sucesso} />

        <button type="submit" style={{ marginTop: 'var(--space-4)' }}>
          Registrar entrada
        </button>
      </form>

      <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none', padding: 0 }}>
        <p className="eyebrow tracking-luxe" style={{ padding: 'var(--space-4)', margin: 0 }}>
          Posição de estoque
        </p>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Em estoque</th>
              <th>Bloqueado</th>
              <th>Disponível</th>
              <th>Custo</th>
              <th>Preço</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <strong>{product.nome}</strong>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    {product.codigo}
                  </p>
                </td>
                <td style={product.estoque === 0 ? { color: 'var(--color-danger)' } : undefined}>
                  {product.estoque}
                </td>
                <td>{product.reservado}</td>
                <td>{getAvailableStock(product)}</td>
                <td>{formatBRL(product.custo)}</td>
                <td className="price">{formatBRL(product.preco)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none', padding: 0 }}>
        <p className="eyebrow tracking-luxe" style={{ padding: 'var(--space-4)', margin: 0 }}>
          Histórico de entradas
        </p>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Produto</th>
              <th>Quantidade</th>
              <th>Custo unitário</th>
              <th>Fornecedor</th>
              <th>Origem</th>
            </tr>
          </thead>
          <tbody>
            {stockEntries.map((entrada) => (
              <tr key={entrada.id}>
                <td>{formatDate(entrada.dataEntrada)}</td>
                <td>{products.find((product) => product.id === entrada.productId)?.nome ?? '—'}</td>
                <td>{entrada.quantidade}</td>
                <td>{formatBRL(entrada.valorCusto)}</td>
                <td>{findFornecedor(entrada.fornecedorId)?.nome ?? '—'}</td>
                <td>{entrada.origem}</td>
              </tr>
            ))}
            {stockEntries.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: 'var(--color-muted-foreground)' }}>
                  Nenhuma entrada registrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminStock
