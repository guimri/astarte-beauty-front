import type { Cupom } from './types'

export const MinimumValueCard = 10

export type CardAllocation = {
  cartaoId: string
  valor: number
}

export function calculateCuponsTotal(cupons: Cupom[]): number {
  return cupons.reduce((soma, cupom) => soma + cupom.valor, 0)
}

export function calculateRemainingAfterCupons(
  total: number,
  cuponsSelecionados: Cupom[]
): number {
  const restante = total - calculateCuponsTotal(cuponsSelecionados)
  return Math.max(restante, 0)
}

export function validateOnlyOnePromotionalCupom(cupons: Cupom[]): boolean {
  const promocionais = cupons.filter((cupom) => cupom.tipo === 'promocional')
  return promocionais.length <= 1
}

export function validateCardAllocations(
  allocations: CardAllocation[],
  valorRestante: number
): { valido: boolean; mensagem?: string } {
  if (valorRestante === 0) {
    return { valido: true }
  }

  if (allocations.length === 0) {
    return {
      valido: false,
      mensagem: 'Selecione ao menos um cartão para pagar o valor restante.',
    }
  }

  const sumAllocations = allocations.reduce((soma, alocacao) => soma + alocacao.valor, 0)

  if (Math.abs(sumAllocations - valorRestante) > 0.01) {
    return {
      valido: false,
      mensagem: 'A soma dos valores nos cartões precisa ser igual ao valor restante da compra.',
    }
  }

  const anyBelowMinimum = allocations.some(
    (alocacao) => alocacao.valor < MinimumValueCard
  )

  if (anyBelowMinimum && allocations.length > 1) {
    return {
      valido: false,
      mensagem: `Cada cartão precisa receber ao menos R$ ${MinimumValueCard.toFixed(2)}.`,
    }
  }

  return { valido: true }
}