/* Análise gerencial: RF0055 a RF0058, RN0071 a RN0074, RNF0043 a RNF0046. */

import type { Order, OrderStatus } from './types'

/* RN0074 - somente compras APROVADA, EM TRANSPORTE ou ENTREGUE entram no cálculo */
const STATUS_CONTABILIZADOS: OrderStatus[] = ['APROVADA', 'EM TRANSPORTE', 'ENTREGUE']

export type MonthlySalesPoint = {
  mesAno: string
  mesAnoLabel: string
  [categoria: string]: string | number
}

export { formatCurrencyBRL } from './Format'

function chaveMes(dataISO: string): string {
  return dataISO.slice(0, 7)
}

function rotuloMes(chave: string): string {
  const [ano, mes] = chave.split('-')
  return `${mes}/${ano}`
}

/* RN0071 - agrupamento por mês dentro do intervalo informado */
function listarMeses(dataInicio: string, dataFim: string): string[] {
  const meses: string[] = []
  const inicio = new Date(`${dataInicio.slice(0, 7)}-01T00:00:00`)
  const fim = new Date(`${dataFim.slice(0, 7)}-01T00:00:00`)
  const cursor = new Date(inicio)

  while (cursor <= fim) {
    const ano = cursor.getFullYear()
    const mes = String(cursor.getMonth() + 1).padStart(2, '0')
    meses.push(`${ano}-${mes}`)
    cursor.setMonth(cursor.getMonth() + 1)
  }

  return meses
}

export function countMonthsInRange(dataInicio: string, dataFim: string): number {
  if (!dataInicio || !dataFim) {
    return 0
  }
  return listarMeses(dataInicio, dataFim).length
}

export type PeriodValidation = {
  valido: boolean
  mensagem?: string
}

/* RF0056 + RN0072 - data fim não pode ser anterior à de início e o intervalo
   deve respeitar o mínimo e o máximo de meses parametrizados. */
export function validateAnalysisPeriod(
  dataInicio: string,
  dataFim: string,
  minimoMeses: number,
  maximoMeses: number
): PeriodValidation {
  if (!dataInicio || !dataFim) {
    return { valido: false, mensagem: 'Informe a data de início e a data de fim do período.' }
  }

  if (dataFim < dataInicio) {
    return { valido: false, mensagem: 'A data de fim não pode ser anterior à data de início.' }
  }

  const meses = countMonthsInRange(dataInicio, dataFim)

  if (meses < minimoMeses) {
    return {
      valido: false,
      mensagem: `O período de análise deve ter no mínimo ${minimoMeses} mês(es).`,
    }
  }

  if (meses > maximoMeses) {
    return {
      valido: false,
      mensagem: `O período de análise deve ter no máximo ${maximoMeses} meses.`,
    }
  }

  return { valido: true }
}

export function getAvailableCategories(orders: Order[]): string[] {
  const categorias = new Set<string>()

  orders
    .filter((order) => STATUS_CONTABILIZADOS.includes(order.status))
    .forEach((order) =>
      order.itens.forEach((item) => item.categorias.forEach((categoria) => categorias.add(categoria)))
    )

  return Array.from(categorias).sort()
}

/* RF0055 / RF0057 - histórico de vendas por categoria dentro do período.
   Um produto associado a mais de uma categoria (RN0012) tem seu valor
   contabilizado em cada categoria, já que o gráfico compara categorias. */
export function buildMonthlySalesByCategory(
  orders: Order[],
  categoriasSelecionadas: string[],
  dataInicio: string,
  dataFim: string
): MonthlySalesPoint[] {
  if (!dataInicio || !dataFim || categoriasSelecionadas.length === 0) {
    return []
  }

  const acumulado: Record<string, Record<string, number>> = {}

  orders
    .filter((order) => {
      if (!STATUS_CONTABILIZADOS.includes(order.status)) {
        return false
      }
      const dataPedido = order.dataCriacao.slice(0, 10)
      return dataPedido >= dataInicio && dataPedido <= dataFim
    })
    .forEach((order) => {
      const chave = chaveMes(order.dataCriacao)

      order.itens.forEach((item) => {
        const valorItem = item.precoUnitario * item.quantidade

        item.categorias
          .filter((categoria) => categoriasSelecionadas.includes(categoria))
          .forEach((categoria) => {
            if (!acumulado[chave]) {
              acumulado[chave] = {}
            }
            acumulado[chave][categoria] = (acumulado[chave][categoria] ?? 0) + valorItem
          })
      })
    })

  /* RN0073 - meses e categorias sem venda valem R$ 0,00, mantendo a linha contínua */
  return listarMeses(dataInicio, dataFim).map((chave) => {
    const ponto: MonthlySalesPoint = { mesAno: chave, mesAnoLabel: rotuloMes(chave) }

    categoriasSelecionadas.forEach((categoria) => {
      ponto[categoria] = Number(((acumulado[chave]?.[categoria] ?? 0)).toFixed(2))
    })

    return ponto
  })
}

/* RF0058 - exportação dos dados do gráfico (período, categoria e valor) */
export function buildSalesCsv(
  dados: MonthlySalesPoint[],
  categorias: string[]
): string {
  const cabecalho = ['Periodo', 'Categoria', 'Valor de venda (R$)']

  const linhas = dados.flatMap((ponto) =>
    categorias.map((categoria) => [
      ponto.mesAnoLabel,
      categoria,
      Number(ponto[categoria] ?? 0).toFixed(2).replace('.', ','),
    ])
  )

  return [cabecalho, ...linhas].map((linha) => linha.join(';')).join('\n')
}

export type DashboardKpis = {
  faturamento: number
  pedidosContabilizados: number
  ticketMedio: number
  itensVendidos: number
}

export function buildDashboardKpis(orders: Order[]): DashboardKpis {
  const contabilizados = orders.filter((order) => STATUS_CONTABILIZADOS.includes(order.status))
  const faturamento = contabilizados.reduce((soma, order) => soma + order.total, 0)
  const itensVendidos = contabilizados.reduce(
    (soma, order) => soma + order.itens.reduce((total, item) => total + item.quantidade, 0),
    0
  )

  return {
    faturamento,
    pedidosContabilizados: contabilizados.length,
    ticketMedio: contabilizados.length > 0 ? faturamento / contabilizados.length : 0,
    itensVendidos,
  }
}

/* Produtos que já tiveram venda efetivada — usado pela inativação automática (RF0013) */
export function getProductsWithSales(orders: Order[]): string[] {
  const ids = new Set<string>()

  orders
    .filter((order) => STATUS_CONTABILIZADOS.includes(order.status))
    .forEach((order) => order.itens.forEach((item) => ids.add(item.productId)))

  return Array.from(ids)
}
