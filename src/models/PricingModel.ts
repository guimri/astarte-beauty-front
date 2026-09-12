/* RF0052 / RN0013 / RN0014 / RN0051 - precificação por grupo e margem de lucro. */

import { findGrupoPrecificacao } from './DomainData'

export function calculateSalePrice(custo: number, grupoPrecificacaoId: string): number {
  const grupo = findGrupoPrecificacao(grupoPrecificacaoId)
  if (!grupo) {
    return Number(custo.toFixed(2))
  }
  return Number((custo * (1 + grupo.margem / 100)).toFixed(2))
}

export function getMargem(grupoPrecificacaoId: string): number {
  return findGrupoPrecificacao(grupoPrecificacaoId)?.margem ?? 0
}

export function getMargemAplicada(preco: number, custo: number): number {
  if (custo <= 0) {
    return 0
  }
  return Number((((preco - custo) / custo) * 100).toFixed(2))
}

export type PriceValidation = {
  valido: boolean
  precisaAutorizacao: boolean
  mensagem?: string
  precoMinimo: number
}

/* RN0014 - só é possível praticar valor abaixo da margem do grupo com
   autorização de um gerente de vendas. */
export function validatePriceChange(
  novoPreco: number,
  custo: number,
  grupoPrecificacaoId: string,
  autorizadoPorGerente: boolean
): PriceValidation {
  const precoMinimo = calculateSalePrice(custo, grupoPrecificacaoId)

  if (novoPreco >= precoMinimo) {
    return { valido: true, precisaAutorizacao: false, precoMinimo }
  }

  if (autorizadoPorGerente) {
    return { valido: true, precisaAutorizacao: true, precoMinimo }
  }

  return {
    valido: false,
    precisaAutorizacao: true,
    precoMinimo,
    mensagem: `Valor abaixo da margem do grupo de precificação (mínimo R$ ${precoMinimo.toFixed(
      2
    )}). É necessária autorização de um gerente de vendas.`,
  }
}

/* RN0051 - itens com custos diferentes: o valor de venda considera o maior custo
   e todos os itens do produto passam a valer o mesmo. */
export function resolveHighestCost(custoAtual: number, novoCusto: number): number {
  return Math.max(custoAtual, novoCusto)
}
