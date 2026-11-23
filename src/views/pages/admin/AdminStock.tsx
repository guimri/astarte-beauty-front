/* RF0051 + RN0050 / RN0051 / RN0061 / RN0062 / RNF0064 - entrada em estoque pelo
   backend, posição de estoque dos produtos e histórico de entradas (compras e
   reentradas por troca - RF0054). */

import { useEffect, useState } from 'react'
import Feedback from '../../components/Feedback'
import {
  adminProductsApi,
  dominioApi,
  estoqueApi,
  type AdminProduct,
  type EntradaEstoque,
  type Fornecedor,
} from '../../../api/adminCatalogApi'
import { mensagemDoErro } from '../../../api/http'
import { formatBRL, formatDate } from '../../../utils/masks'
import '../../components/Checkout.css'

function hoje() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function carregarTudo() {
  return Promise.all([adminProductsApi.buscar(), estoqueApi.listar(), dominioApi.fornecedores()])
}

function AdminStock() {
  const [produtos, setProdutos] = useState<AdminProduct[]>([])
  const [entradas, setEntradas] = useState<EntradaEstoque[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])

  const [produtoId, setProdutoId] = useState('')
  const [quantidade, setQuantidade] = useState(1)
  const [valorCusto, setValorCusto] = useState('')
  const [fornecedorId, setFornecedorId] = useState('')
  const [dataEntrada, setDataEntrada] = useState(hoje())
  const [registrando, setRegistrando] = useState(false)

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  function aplicar([p, e, f]: [AdminProduct[], EntradaEstoque[], Fornecedor[]]) {
    setProdutos(p)
    setEntradas(e)
    setFornecedores(f)
  }

  useEffect(() => {
    carregarTudo()
      .then(aplicar)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
  }, [])

  const produtoSelecionado = produtos.find((produto) => produto.id === produtoId)
  const nomeDoProduto = (id: string) => produtos.find((p) => p.id === id)?.nome ?? '—'

  async function registrar(event: React.FormEvent) {
    event.preventDefault()
    setErros([])
    setSucesso('')

    // RN0050 / RN0061 / RN0062 - conferidos também no backend
    const pendentes: string[] = []
    if (!produtoId) pendentes.push('Selecione o produto.')
    if (!quantidade || quantidade <= 0) pendentes.push('A quantidade deve ser maior que zero.')
    if (!valorCusto || Number(valorCusto) <= 0) pendentes.push('Informe o valor de custo.')
    if (!fornecedorId) pendentes.push('Selecione o fornecedor.')
    if (!dataEntrada) pendentes.push('Informe a data de entrada.')
    if (pendentes.length > 0) {
      setErros(pendentes)
      return
    }

    setRegistrando(true)
    try {
      const entrada = await estoqueApi.registrar({
        produtoId,
        quantidade,
        valorCusto: Number(valorCusto),
        fornecedorId,
        dataEntrada,
      })
      setSucesso(
        `Entrada registrada: ${entrada.quantidade} item(ns) de ${nomeDoProduto(produtoId)}. ` +
          `Estoque atual ${entrada.estoqueAtual}; valor de venda ${formatBRL(entrada.precoAtual)}.`
      )
      setQuantidade(1)
      setValorCusto('')
      aplicar(await carregarTudo())
    } catch (erro) {
      setErros([mensagemDoErro(erro)])
    } finally {
      setRegistrando(false)
    }
  }

  return (
    <div>
      <p className="eyebrow tracking-luxe">Controle</p>
      <h1>Estoque</h1>

      <form onSubmit={registrar} className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}>
        <p className="eyebrow tracking-luxe">Nova entrada em estoque</p>

        <div className="checkout-subcard__grid">
          <div>
            <label>Produto</label>
            <select value={produtoId} onChange={(e) => setProdutoId(e.target.value)} data-cy="estoque-produto">
              <option value="">Selecione</option>
              {produtos.map((produto) => (
                <option key={produto.id} value={produto.id}>
                  {produto.codigo} — {produto.nome}
                  {produto.ativo ? '' : ' (inativo)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Quantidade</label>
            <input type="number" min={1} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))} data-cy="estoque-quantidade" />
          </div>

          <div>
            <label>Valor de custo (unitário)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={valorCusto}
              onChange={(e) => setValorCusto(e.target.value)}
              data-cy="estoque-custo"
            />
          </div>

          <div>
            <label>Fornecedor</label>
            <select value={fornecedorId} onChange={(e) => setFornecedorId(e.target.value)} data-cy="estoque-fornecedor">
              <option value="">Selecione</option>
              {fornecedores.map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>
                  {fornecedor.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Data de entrada</label>
            <input type="date" max={hoje()} value={dataEntrada} onChange={(e) => setDataEntrada(e.target.value)} />
          </div>
        </div>

        {/* RN0051 - custos diferentes: o valor de venda considera o maior custo */}
        {produtoSelecionado && (
          <p className="eyebrow" style={{ marginTop: 'var(--space-3)' }}>
            Custo atual do produto: {formatBRL(produtoSelecionado.custo)} · grupo {produtoSelecionado.grupoPrecificacaoNome}{' '}
            ({produtoSelecionado.margemGrupo}%) · preço atual {formatBRL(produtoSelecionado.preco)}. Se o novo custo for
            maior, todos os itens passam a valer o preço recalculado sobre ele.
          </p>
        )}

        <Feedback erros={erros} sucesso={sucesso} />

        <button type="submit" disabled={registrando} style={{ marginTop: 'var(--space-4)' }} data-cy="estoque-registrar">
          Registrar entrada
        </button>
      </form>

      <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none', padding: 0, overflowX: 'auto' }}>
        <p className="eyebrow tracking-luxe" style={{ padding: 'var(--space-4)', margin: 0 }}>
          Posição de estoque
        </p>
        <table className="admin-table" data-cy="estoque-posicao">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Em estoque</th>
              <th>Bloqueado em carrinhos</th>
              <th>Disponível</th>
              <th>Custo</th>
              <th>Preço</th>
            </tr>
          </thead>
          <tbody>
            {produtos
              .filter((produto) => produto.ativo)
              .map((produto) => (
                <tr key={produto.id}>
                  <td>
                    <strong>{produto.nome}</strong>
                    <p className="eyebrow" style={{ margin: 0 }}>
                      {produto.codigo}
                    </p>
                  </td>
                  <td style={produto.estoque === 0 ? { color: 'var(--color-danger)' } : undefined}>{produto.estoque}</td>
                  <td>{produto.reservado}</td>
                  <td>{produto.disponivel}</td>
                  <td>{formatBRL(produto.custo)}</td>
                  <td className="price">{formatBRL(produto.preco)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none', padding: 0, overflowX: 'auto' }}>
        <p className="eyebrow tracking-luxe" style={{ padding: 'var(--space-4)', margin: 0 }}>
          Histórico de entradas (mais recentes)
        </p>
        <table className="admin-table" data-cy="estoque-historico">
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
            {entradas.map((entrada) => (
              <tr key={entrada.id}>
                <td>{formatDate(entrada.dataEntrada)}</td>
                <td>{nomeDoProduto(entrada.produtoId)}</td>
                <td>{entrada.quantidade}</td>
                <td>{formatBRL(entrada.valorCusto)}</td>
                <td>{entrada.fornecedorNome ?? '—'}</td>
                <td>{entrada.origem === 'TROCA' ? 'Reentrada por troca' : 'Compra'}</td>
              </tr>
            ))}
            {entradas.length === 0 && (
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
