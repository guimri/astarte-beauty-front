import type { Order, OrderStatus } from './types'

const VALID_STATUS: OrderStatus[] = [
  'PAGAMENTO REALIZADO',
  'EM TRÂNSITO',
  'ENTREGUE',
  'TROCA SOLICITADA',
  'TROCA ACEITA',
  'TROCA NEGADA',
  'ITEM ENVIADO',
  'ITEM RECEBIDO',
  'TROCA PROCESSADA',
]

export type MonthlySalesPoint = {
  mesAno: string 
  mesAnoLabel: string 
  [categoria: string]: string | number
}

function formatMesAno(dataISO: string): { chave: string; label: string } {
  const data = new Date(dataISO)
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return { chave: `${ano}-${mes}`, label: `${mes}/${ano}` }
}

export function getAvailableCategories(orders: Order[]): string[] {
  const categorias = new Set<string>()

  orders.forEach((order) => {
    order.itens.forEach((item) => {
      categorias.add(item.product.categoria)
    })
  })

  return Array.from(categorias).sort()
}

export function buildMonthlySalesByCategory(
  orders: Order[],
  categoriasSelecionadas: string[],
  dataInicio: string,
  dataFim: string
): MonthlySalesPoint[] {
  const pedidosValidos = orders.filter((order) => {
    if (!VALID_STATUS.includes(order.status)) {
      return false
    }

    const dataPedido = order.dataCriacao.slice(0, 10)
    if (dataInicio && dataPedido < dataInicio) {
      return false
    }
    if (dataFim && dataPedido > dataFim) {
      return false
    }

    return true
  })

  const acumulado: Record<string, Record<string, number>> = {}

  pedidosValidos.forEach((order) => {
    const { chave } = formatMesAno(order.dataCriacao)

    order.itens.forEach((item) => {
      if (!categoriasSelecionadas.includes(item.product.categoria)) {
        return
      }

      if (!acumulado[chave]) {
        acumulado[chave] = {}
      }

      const valorItem = item.product.preco * item.quantidade
      acumulado[chave][item.product.categoria] =
        (acumulado[chave][item.product.categoria] ?? 0) + valorItem
    })
  })

  const mesesOrdenados = Object.keys(acumulado).sort()

  return mesesOrdenados.map((chave) => {
    const [ano, mes] = chave.split('-')
    const ponto: MonthlySalesPoint = {
      mesAno: chave,
      mesAnoLabel: `${mes}/${ano}`,
    }

    categoriasSelecionadas.forEach((categoria) => {
      ponto[categoria] = acumulado[chave][categoria] ?? 0
    })

    return ponto
  })
}

export function formatCurrencyBRL(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}