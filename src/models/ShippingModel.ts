/* RF0034 - cálculo de frete com base nos itens selecionados e no endereço do cliente.
   Simulação de front-end: tabela por região (faixa de CEP) + peso total. */

import type { Address } from './types'

type FaixaRegiao = {
  regiao: string
  prefixo: string
  base: number
  porKg: number
  prazoDias: number
}

const REGIOES: FaixaRegiao[] = [
  { regiao: 'Sudeste (SP)', prefixo: '0', base: 12.9, porKg: 2.5, prazoDias: 2 },
  { regiao: 'Sudeste (SP interior)', prefixo: '1', base: 15.9, porKg: 3.0, prazoDias: 3 },
  { regiao: 'Sudeste (RJ/ES)', prefixo: '2', base: 18.9, porKg: 3.4, prazoDias: 4 },
  { regiao: 'Sudeste (MG)', prefixo: '3', base: 19.9, porKg: 3.6, prazoDias: 4 },
  { regiao: 'Nordeste (BA/SE)', prefixo: '4', base: 27.9, porKg: 4.8, prazoDias: 7 },
  { regiao: 'Nordeste (PE/AL/PB/RN)', prefixo: '5', base: 29.9, porKg: 5.2, prazoDias: 8 },
  { regiao: 'Norte/Nordeste (CE/PI/MA/PA/AM)', prefixo: '6', base: 33.9, porKg: 5.8, prazoDias: 10 },
  { regiao: 'Centro-Oeste e DF', prefixo: '7', base: 24.9, porKg: 4.2, prazoDias: 6 },
  { regiao: 'Sul (PR/SC)', prefixo: '8', base: 21.9, porKg: 3.8, prazoDias: 5 },
  { regiao: 'Sul (RS)', prefixo: '9', base: 23.9, porKg: 4.0, prazoDias: 6 },
]

const FRETE_GRATIS_ACIMA_DE = 299

export type ShippingQuote = {
  valor: number
  regiao: string
  prazoDias: number
  gratis: boolean
}

export function calculateShipping(
  endereco: Address | null,
  pesoTotalGramas: number,
  subtotal: number
): ShippingQuote | null {
  if (!endereco) {
    return null
  }

  const cep = endereco.cep.replace(/\D/g, '')
  const faixa = REGIOES.find((item) => item.prefixo === cep.charAt(0)) ?? REGIOES[0]

  const pesoKg = Math.max(0.3, pesoTotalGramas / 1000)
  const valor = Number((faixa.base + pesoKg * faixa.porKg).toFixed(2))
  const gratis = subtotal >= FRETE_GRATIS_ACIMA_DE

  return {
    valor: gratis ? 0 : valor,
    regiao: faixa.regiao,
    prazoDias: faixa.prazoDias,
    gratis,
  }
}

export const LIMITE_FRETE_GRATIS = FRETE_GRATIS_ACIMA_DE
