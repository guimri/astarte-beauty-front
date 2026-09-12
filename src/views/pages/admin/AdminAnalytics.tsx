/* RF0055 a RF0058 + RN0071 a RN0074 + RNF0043 a RNF0046. */

import { useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useSalesController } from '../../../controllers/useSalesController'
import { useCatalogController } from '../../../controllers/useCatalogController'
import { useSupportController } from '../../../controllers/useSupportController'
import Feedback from '../../components/Feedback'
import {
  buildDashboardKpis,
  buildMonthlySalesByCategory,
  buildSalesCsv,
  formatCurrencyBRL,
  getAvailableCategories,
  validateAnalysisPeriod,
} from '../../../models/AnalyticsModel'

const LINE_COLORS = ['#982649', '#3c787e', '#99621e', '#6b5a1a', '#5b6bb0', '#a3312a']

function primeiroDiaMesesAtras(meses: number): string {
  const data = new Date()
  data.setDate(1)
  data.setMonth(data.getMonth() - meses)
  return data.toISOString().slice(0, 10)
}

function hoje(): string {
  return new Date().toISOString().slice(0, 10)
}

type Filtro = {
  dataInicio: string
  dataFim: string
  categorias: string[]
}

function AdminAnalytics() {
  const { orders } = useSalesController()
  const { products } = useCatalogController()
  const { systemParams } = useSupportController()

  const categoriasDisponiveis = getAvailableCategories(orders)

  const [dataInicio, setDataInicio] = useState(primeiroDiaMesesAtras(5))
  const [dataFim, setDataFim] = useState(hoje())
  const [categorias, setCategorias] = useState<string[]>([])
  const [erros, setErros] = useState<string[]>([])

  /* o filtro só passa a valer depois de submetido e validado (RF0056) */
  const [filtroAplicado, setFiltroAplicado] = useState<Filtro>({
    dataInicio: primeiroDiaMesesAtras(5),
    dataFim: hoje(),
    categorias: [],
  })

  /* as categorias marcadas acompanham as disponíveis enquanto o usuário não escolhe */
  const selecionadas = categorias.length > 0 ? categorias : categoriasDisponiveis
  const categoriasDoGrafico =
    filtroAplicado.categorias.length > 0 ? filtroAplicado.categorias : categoriasDisponiveis

  const kpis = buildDashboardKpis(orders)
  const produtosAtivos = products.filter((product) => product.ativo).length

  const dados = buildMonthlySalesByCategory(
    orders,
    categoriasDoGrafico,
    filtroAplicado.dataInicio,
    filtroAplicado.dataFim
  )

  function aplicarFiltro(event: React.FormEvent) {
    event.preventDefault()

    /* RF0056 + RN0072 - validação do período */
    const validacao = validateAnalysisPeriod(
      dataInicio,
      dataFim,
      systemParams.periodoAnaliseMinimoMeses,
      systemParams.periodoAnaliseMaximoMeses
    )

    if (!validacao.valido) {
      setErros([validacao.mensagem!])
      return
    }

    if (selecionadas.length === 0) {
      setErros(['Selecione ao menos uma categoria para comparação.'])
      return
    }

    setErros([])
    setFiltroAplicado({ dataInicio, dataFim, categorias: selecionadas })
  }

  function alternarCategoria(categoria: string) {
    const base = categorias.length > 0 ? categorias : categoriasDisponiveis
    setCategorias(
      base.includes(categoria) ? base.filter((item) => item !== categoria) : [...base, categoria]
    )
  }

  /* RF0058 - exportação em planilha (CSV) */
  function exportar() {
    const csv = buildSalesCsv(dados, categoriasDoGrafico)
    /* BOM para que o Excel abra o CSV em UTF-8 */
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = `analise-vendas-${filtroAplicado.dataInicio}-a-${filtroAplicado.dataFim}.csv`
    link.click()

    URL.revokeObjectURL(url)
  }

  const cards = [
    { label: 'Faturamento', valor: formatCurrencyBRL(kpis.faturamento) },
    { label: 'Compras contabilizadas', valor: String(kpis.pedidosContabilizados) },
    { label: 'Ticket médio', valor: formatCurrencyBRL(kpis.ticketMedio) },
    { label: 'Itens vendidos', valor: String(kpis.itensVendidos) },
    { label: 'Produtos ativos', valor: String(produtosAtivos) },
  ]

  return (
    <div>
      <p className="eyebrow tracking-luxe">Painel gerencial</p>
      <h1>Análise de vendas</h1>
      <p className="eyebrow">
        Somente compras com status APROVADA, EM TRANSPORTE ou ENTREGUE são contabilizadas.
      </p>

      <div
        className="grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginTop: 'var(--space-6)' }}
      >
        {cards.map((card) => (
          <div key={card.label} className="card">
            <p className="eyebrow tracking-luxe">{card.label}</p>
            <p
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.8rem',
                margin: 'var(--space-2) 0 0',
              }}
            >
              {card.valor}
            </p>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}>
        <form onSubmit={aplicarFiltro}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div>
              <label>Data início</label>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                style={{ marginBottom: 0 }}
              />
            </div>
            <div>
              <label>Data fim</label>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                style={{ marginBottom: 0 }}
              />
            </div>
            <button type="submit" style={{ alignSelf: 'flex-end' }}>
              Filtrar
            </button>
          </div>

          <p className="eyebrow" style={{ marginTop: 'var(--space-2)' }}>
            Período permitido: de {systemParams.periodoAnaliseMinimoMeses} a{' '}
            {systemParams.periodoAnaliseMaximoMeses} meses.
          </p>

          {/* RF0057 - seleção de categorias para comparação */}
          <div style={{ marginTop: 'var(--space-4)' }}>
            <p className="eyebrow tracking-luxe" style={{ marginBottom: 'var(--space-2)' }}>
              Categorias
            </p>

            {categoriasDisponiveis.length === 0 && <p>Nenhuma venda contabilizada ainda.</p>}

            <div className="row" style={{ flexWrap: 'wrap' }}>
              {categoriasDisponiveis.map((categoria) => (
                <label key={categoria} className="row" style={{ marginBottom: 0, width: 'auto' }}>
                  <input
                    type="checkbox"
                    checked={selecionadas.includes(categoria)}
                    onChange={() => alternarCategoria(categoria)}
                  />
                  {categoria}
                </label>
              ))}
            </div>
          </div>

          <Feedback erros={erros} />
        </form>
      </div>

      {dados.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }}>
          {/* RNF0043 a RNF0046 - gráfico de linhas, eixo Y em R$, legenda e tooltip */}
          <ResponsiveContainer width="100%" height={360}>
            <LineChart data={dados}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="mesAnoLabel" stroke="var(--color-ink)" />
              <YAxis
                tickFormatter={(valor) => formatCurrencyBRL(Number(valor))}
                width={110}
                stroke="var(--color-ink)"
              />
              <Tooltip formatter={(valor) => formatCurrencyBRL(Number(valor))} />
              <Legend verticalAlign="bottom" />
              {categoriasDoGrafico.map((categoria, index) => (
                <Line
                  key={categoria}
                  type="monotone"
                  dataKey={categoria}
                  stroke={LINE_COLORS[index % LINE_COLORS.length]}
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>

          <button onClick={exportar} className="btn-outline" style={{ marginTop: 'var(--space-4)' }}>
            Exportar dados (CSV)
          </button>
        </div>
      )}

      {dados.length === 0 && categoriasDisponiveis.length > 0 && (
        <p style={{ marginTop: 'var(--space-5)' }}>
          Nenhuma venda encontrada para o período e as categorias selecionadas.
        </p>
      )}
    </div>
  )
}

export default AdminAnalytics
