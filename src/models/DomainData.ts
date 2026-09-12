/* RNF0013 - "script de implantação" das tabelas de domínio do sistema.
   Fonte única de verdade para as listas usadas por Views e Models. */

import type { GrupoPrecificacao, Fornecedor, SystemParams } from './types'

export const CATEGORIAS = ['Maquiagem', 'Skincare', 'Haircare', 'Perfumes', 'Corpo e Banho']

export const TIPOS_PRODUTO = [
  'Batom',
  'Base',
  'Máscara',
  'Protetor Solar',
  'Sérum',
  'Hidratante',
  'Shampoo',
  'Condicionador',
  'Perfume',
  'Óleo Corporal',
]

export const MARCAS = ['Astarte', 'Astarte Pro', 'Lumiére', 'Verdant', 'Nocturne']

export const INDICACOES_USO = [
  'Pele oleosa',
  'Pele seca',
  'Pele mista',
  'Pele sensível',
  'Cabelos lisos',
  'Cabelos cacheados',
  'Uso diário',
  'Uso noturno',
]

export const BANDEIRAS = ['Visa', 'Mastercard', 'Elo', 'American Express', 'Hipercard']

export const TIPOS_RESIDENCIA = ['Casa', 'Apartamento', 'Condomínio', 'Comercial']

export const TIPOS_LOGRADOURO = ['Rua', 'Avenida', 'Travessa', 'Alameda', 'Praça', 'Rodovia']

export const TIPOS_TELEFONE = ['Celular', 'Residencial', 'Comercial']

export const GENEROS = ['Feminino', 'Masculino', 'Outro', 'Prefiro não informar']

/* RN0015 / RN0016 / RN0017 - categorias de ativação e inativação */
export const CATEGORIAS_INATIVACAO = [
  'FORA DE MERCADO',
  'FORA DE LINHA',
  'PRODUTO VENCIDO',
  'BAIXA DEMANDA',
  'PROBLEMA DE QUALIDADE',
]

export const CATEGORIA_INATIVACAO_AUTOMATICA = 'FORA DE MERCADO'

export const CATEGORIAS_ATIVACAO = [
  'REPOSIÇÃO DE ESTOQUE',
  'RETORNO DE LINHA',
  'NOVA CAMPANHA',
  'CORREÇÃO DE CADASTRO',
]

/* RN0013 / RN0014 - grupos de precificação com margem de lucro */
export const GRUPOS_PRECIFICACAO: GrupoPrecificacao[] = [
  { id: 'gp-1', nome: 'Linha Essencial', margem: 60 },
  { id: 'gp-2', nome: 'Linha Premium', margem: 110 },
  { id: 'gp-3', nome: 'Linha Perfumaria', margem: 140 },
  { id: 'gp-4', nome: 'Linha Promocional', margem: 30 },
]

export const FORNECEDORES: Fornecedor[] = [
  { id: 'f-1', nome: 'Distribuidora Aurora' },
  { id: 'f-2', nome: 'Cosmetic Supply BR' },
  { id: 'f-3', nome: 'Verdant Naturais' },
  { id: 'f-4', nome: 'Importadora Nocturne' },
]

export const DEFAULT_SYSTEM_PARAMS: SystemParams = {
  precoMinimoInativacao: 25,
  prazoBloqueioCarrinhoMinutos: 30,
  avisoAntesExpiracaoMinutos: 5,
  valorMinimoPorCartao: 10,
  periodoAnaliseMinimoMeses: 1,
  periodoAnaliseMaximoMeses: 24,
}

export function findGrupoPrecificacao(id: string): GrupoPrecificacao | undefined {
  return GRUPOS_PRECIFICACAO.find((grupo) => grupo.id === id)
}

export function findFornecedor(id: string): Fornecedor | undefined {
  return FORNECEDORES.find((fornecedor) => fornecedor.id === id)
}
