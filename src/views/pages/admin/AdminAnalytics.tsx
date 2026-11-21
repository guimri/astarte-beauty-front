/* RF0055 / RF0056 / RF0057 + RN0071 a RN0073 + RNF0043 a RNF0046 + RNF0011.
   Histórico de vendas por categoria, consultado no backend. Critérios da
   atividade: acesso só do administrador, meses no eixo X, valor total em R$ e
   somente compras ENTREGUE (prevalece sobre o RN0074 do DRS). A compra entra
   no mês em que foi feita. Exportação (RF0058) e outros indicadores estão
   fora do escopo desta entrega. */

import { useEffect, useState } from 'react'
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
import { useSessionController } from '../../../controllers/useSessionController'
import Feedback from '../../components/Feedback'
import { analyticsApi, rotuloMes, toPontosDoGrafico, type AnaliseVendas } from '../../../api/analyticsApi'
import { mensagemDoErro } from '../../../api/http'
import { formatBRL } from '../../../utils/masks'

/* RNF0043 - uma cor distinta por categoria */
const CORES = ['#982649', '#3c787e', '#99621e', '#5b6bb0', '#6b5a1a', '#a3312a', '#2f6f4f', '#7a4fa0']

function primeiroDiaMesesAtras(meses: number): string {
  const data = new Date()
  data.setDate(1)
  data.setMonth(data.getMonth() - meses)
  return data.toISOString().slice(0, 10)
}

function hoje(): string {
  return new Date().toISOString().slice(0, 10)
}

function AdminAnalytics() {
  const { loggedInCustomer } = useSessionController()
  const ehAdministrador = loggedInCustomer?.perfil === 'ADMINISTRADOR'

  const [dataInicio, setDataInicio] = useState(primeiroDiaMesesAtras(5))
  const [dataFim, setDataFim] = useState(hoje())
  const [categoriasDisponiveis, setCategoriasDisponiveis] = useState<string[]>([])
  const [selecionadas, setSelecionadas] = useState<string[]>([])
  const [analise, setAnalise] = useState<AnaliseVendas | null>(null)
  const [erros, setErros] = useState<string[]>([])
  const [consultando, setConsultando] = useState(false)

  /* RF0057 - categorias que podem ser comparadas */
  useEffect(() => {
    if (!ehAdministrador) {
      return
    }
    analyticsApi
      .categorias()
      .then(setCategoriasDisponiveis)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
  }, [ehAdministrador])

  /* critério da atividade: o gráfico é acessado somente pelo perfil administrador */
  if (!ehAdministrador) {
    return (
      <div data-cy="analise-acesso-negado">
        <p className="eyebrow tracking-luxe">Acesso restrito</p>
        <h1>Análise de vendas</h1>
        <p style={{ color: 'var(--color-muted-foreground)' }}>
          A análise do histórico de vendas é exclusiva do perfil administrador.
        </p>
      </div>
    )
  }

  function alternarCategoria(categoria: string) {
    setSelecionadas((atuais) =>
      atuais.includes(categoria) ? atuais.filter((item) => item !== categoria) : [...atuais, categoria]
    )
  }

  /* RF0055 - consulta o período e as categorias; validações de RF0056/RN0072 na API */
  async function consultar(event: React.FormEvent) {
    event.preventDefault()
    setConsultando(true)
    try {
      setAnalise(await analyticsApi.consultar(dataInicio, dataFim, selecionadas))
      setErros([])
    } catch (erro) {
      setAnalise(null)
      setErros([mensagemDoErro(erro)])
    } finally {
      setConsultando(false)
    }
  }

  const pontos = analise ? toPontosDoGrafico(analise) : []

  return (
    <div>
      <p className="eyebrow tracking-luxe">Painel gerencial</p>
      <h1>Análise de vendas</h1>
      <p className="eyebrow">
        Valor total das vendas por categoria, agrupado por mês da compra. Somente compras com status ENTREGUE são
        contabilizadas.
      </p>

      <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}>
        <form onSubmit={consultar}>
          {/* RF0056 - período de análise */}
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div>
              <label>Data de início</label>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                style={{ marginBottom: 0 }}
                data-cy="analise-inicio"
              />
            </div>
            <div>
              <label>Data de fim</label>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                style={{ marginBottom: 0 }}
                data-cy="analise-fim"
              />
            </div>
            <button type="submit" disabled={consultando} style={{ alignSelf: 'flex-end' }} data-cy="analise-consultar">
              Consultar
            </button>
          </div>

          {/* RF0057 - seleção de categorias para comparação */}
          <div style={{ marginTop: 'var(--space-4)' }}>
            <p className="eyebrow tracking-luxe" style={{ marginBottom: 'var(--space-2)' }}>
              Categorias para comparar
            </p>

            {categoriasDisponiveis.length === 0 && <p>Nenhuma categoria cadastrada.</p>}

            <div className="row" style={{ flexWrap: 'wrap' }}>
              {categoriasDisponiveis.map((categoria) => (
                <label key={categoria} className="row" style={{ marginBottom: 0, width: 'auto' }}>
                  <input
                    type="checkbox"
                    checked={selecionadas.includes(categoria)}
                    onChange={() => alternarCategoria(categoria)}
                    data-cy={`analise-categoria-${categoria}`}
                  />
                  {categoria}
                </label>
              ))}
            </div>
          </div>

          <Feedback erros={erros} />
        </form>
      </div>

      {analise && (
        <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }} data-cy="analise-resultado">
          <p className="eyebrow tracking-luxe" data-cy="analise-periodo">
            Período: {rotuloMes(analise.meses[0])} a {rotuloMes(analise.meses[analise.meses.length - 1])}
          </p>

          {/* RNF0043 - linhas por categoria; RNF0044 - eixo Y em R$; RNF0045 - legenda embaixo; RNF0046 - tooltip */}
          <div data-cy="analise-grafico">
            <ResponsiveContainer width="100%" height={360}>
              <LineChart data={pontos} margin={{ top: 10, right: 24, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                {/* RNF0043 - todos os meses do período no eixo X; inclinados quando são muitos */}
                <XAxis
                  dataKey="mesAno"
                  stroke="var(--color-ink)"
                  interval={0}
                  angle={pontos.length > 12 ? -45 : 0}
                  textAnchor={pontos.length > 12 ? 'end' : 'middle'}
                  height={pontos.length > 12 ? 60 : 30}
                />
                <YAxis tickFormatter={(valor) => formatBRL(Number(valor))} width={110} stroke="var(--color-ink)" />
                <Tooltip formatter={(valor) => formatBRL(Number(valor))} />
                <Legend verticalAlign="bottom" />
                {analise.series.map((serie, indice) => (
                  <Line
                    key={serie.categoria}
                    type="monotone"
                    dataKey={serie.categoria}
                    name={serie.categoria}
                    stroke={CORES[indice % CORES.length]}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* os mesmos valores do gráfico, para leitura exata */}
          <div style={{ overflowX: 'auto', marginTop: 'var(--space-5)' }}>
            <table className="admin-table" data-cy="analise-tabela">
              <thead>
                <tr>
                  <th>Categoria</th>
                  {analise.meses.map((mes) => (
                    <th key={mes}>{rotuloMes(mes)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analise.series.map((serie) => (
                  <tr key={serie.categoria} data-cy={`analise-linha-${serie.categoria}`}>
                    <td>{serie.categoria}</td>
                    {serie.valores.map((valor, indice) => (
                      <td key={analise.meses[indice]} data-cy={`analise-valor-${serie.categoria}-${analise.meses[indice]}`}>
                        {formatBRL(Number(valor))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminAnalytics
