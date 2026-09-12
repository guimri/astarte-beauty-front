/* Pagamento: RF0036, RF0037, RN0033, RN0034, RN0035, RN0036, RN0037, RN0038. */

import type { Autorizacao, CreditCard, Cupom, CupomAplicado, CartaoAplicado } from './types'

export type CardAllocation = {
  cartaoId: string
  valor: number
}

export type ValidationResult = {
  valido: boolean
  mensagem?: string
}

export function calculateCuponsTotal(cupons: Cupom[]): number {
  return Number(cupons.reduce((soma, cupom) => soma + cupom.valor, 0).toFixed(2))
}

export function calculateRemainingAfterCupons(total: number, cupons: Cupom[]): number {
  return Number(Math.max(total - calculateCuponsTotal(cupons), 0).toFixed(2))
}

/* RN0036 - o excedente dos cupons vira um novo cupom de troca */
export function calculateCupomChange(total: number, cupons: Cupom[]): number {
  return Number(Math.max(calculateCuponsTotal(cupons) - total, 0).toFixed(2))
}

/* RN0033 - apenas um cupom promocional por compra */
export function validateOnlyOnePromotionalCupom(cupons: Cupom[]): ValidationResult {
  const promocionais = cupons.filter((cupom) => cupom.tipo === 'PROMOCIONAL')

  if (promocionais.length > 1) {
    return {
      valido: false,
      mensagem: 'Apenas um cupom promocional pode ser utilizado por compra.',
    }
  }

  return { valido: true }
}

/* RN0036 - o sistema não deve permitir o uso de cupons que superem a compra
   desnecessariamente: nenhum cupom selecionado pode ser dispensável. */
export function validateCupomSelection(total: number, cupons: Cupom[]): ValidationResult {
  const soma = calculateCuponsTotal(cupons)

  if (soma <= total || cupons.length <= 1) {
    return { valido: true }
  }

  const dispensavel = cupons.find((cupom) => soma - cupom.valor >= total)

  if (dispensavel) {
    return {
      valido: false,
      mensagem: `O cupom ${dispensavel.codigo} é desnecessário para esta compra. Remova-o para prosseguir.`,
    }
  }

  return { valido: true }
}

/* RN0034 / RN0035 - mínimo por cartão, com a exceção do pagamento combinado com cupons */
export function validateCardAllocations(
  allocations: CardAllocation[],
  valorRestante: number,
  valorMinimoPorCartao: number,
  usouCupons: boolean
): ValidationResult {
  if (valorRestante <= 0) {
    return { valido: true }
  }

  if (allocations.length === 0) {
    return { valido: false, mensagem: 'Selecione ao menos um cartão para pagar o valor restante.' }
  }

  const soma = allocations.reduce((total, alocacao) => total + alocacao.valor, 0)

  if (Math.abs(soma - valorRestante) > 0.01) {
    return {
      valido: false,
      mensagem: `A soma dos valores nos cartões (R$ ${soma.toFixed(
        2
      )}) precisa ser igual ao valor restante da compra (R$ ${valorRestante.toFixed(2)}).`,
    }
  }

  if (allocations.some((alocacao) => alocacao.valor <= 0)) {
    return { valido: false, mensagem: 'Informe um valor maior que zero para cada cartão selecionado.' }
  }

  const abaixoDoMinimo = allocations.filter((alocacao) => alocacao.valor < valorMinimoPorCartao)

  if (abaixoDoMinimo.length === 0) {
    return { valido: true }
  }

  /* RN0035 - só é permitido pagar menos que o mínimo quando o restante após os
     cupons já é menor que o mínimo e há um único cartão envolvido. */
  const excecaoPermitida =
    usouCupons && allocations.length === 1 && valorRestante < valorMinimoPorCartao

  if (excecaoPermitida) {
    return { valido: true }
  }

  return {
    valido: false,
    mensagem: `Cada cartão precisa receber ao menos R$ ${valorMinimoPorCartao.toFixed(
      2
    )}. Valores menores só são permitidos quando o restante após os cupons for inferior a esse mínimo.`,
  }
}

/* RN0037 - validade e veracidade dos cupons utilizados */
export function validateCupons(
  cupons: Cupom[],
  customerId: string,
  hoje = new Date()
): ValidationResult {
  const invalido = cupons.find(
    (cupom) =>
      cupom.usado ||
      cupom.customerId !== customerId ||
      new Date(cupom.validade).getTime() < hoje.getTime()
  )

  if (invalido) {
    return {
      valido: false,
      mensagem: `O cupom ${invalido.codigo} não é válido (já utilizado, expirado ou de outro titular).`,
    }
  }

  return { valido: true }
}

/* RN0037 - aceite da compra pela operadora de cartão de crédito.
   Simulação de front-end: o retorno da operadora é mockado, com a possibilidade
   de forçar uma recusa para demonstrar o fluxo REPROVADA (RN0038). */
export function authorizePayment(
  cartoes: CartaoAplicado[],
  cupons: CupomAplicado[],
  forcarRecusa: boolean
): Autorizacao {
  const data = new Date().toISOString()

  if (forcarRecusa) {
    return {
      aprovado: false,
      mensagem: 'Operadora de cartão de crédito recusou a transação.',
      data,
    }
  }

  if (cartoes.length === 0 && cupons.length === 0) {
    return { aprovado: false, mensagem: 'Nenhuma forma de pagamento informada.', data }
  }

  return {
    aprovado: true,
    mensagem:
      cartoes.length > 0
        ? 'Pagamento autorizado pela operadora de cartão de crédito.'
        : 'Pagamento validado integralmente com cupons.',
    data,
  }
}

export function toCupomAplicado(cupom: Cupom): CupomAplicado {
  return { cupomId: cupom.id, codigo: cupom.codigo, tipo: cupom.tipo, valor: cupom.valor }
}

export function toCartaoAplicado(card: CreditCard, valor: number): CartaoAplicado {
  return {
    cartaoId: card.id,
    bandeira: card.bandeira,
    final: card.numero.replace(/\D/g, '').slice(-4),
    valor: Number(valor.toFixed(2)),
  }
}

export function createCupom(
  customerId: string,
  valor: number,
  tipo: Cupom['tipo'],
  prefixo: string
): Cupom {
  const validade = new Date()
  validade.setFullYear(validade.getFullYear() + 1)

  return {
    id: crypto.randomUUID(),
    customerId,
    tipo,
    codigo: `${prefixo}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    valor: Number(valor.toFixed(2)),
    usado: false,
    dataGeracao: new Date().toISOString(),
    validade: validade.toISOString(),
  }
}

export function isCupomValido(cupom: Cupom, hoje = new Date()): boolean {
  return !cupom.usado && new Date(cupom.validade).getTime() >= hoje.getTime()
}
