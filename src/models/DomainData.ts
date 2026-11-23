/* Listas fixas usadas pelas telas. As tabelas de domínio com registro no banco
   (grupos de precificação e fornecedores - RNF0013) vêm do backend: ver
   api/adminCatalogApi.ts (dominioApi). As categorias de ativação/inativação
   repetem as validadas no backend (ProductService). */

import type { SystemParams } from './types'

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

export const CATEGORIAS_ATIVACAO = [
  'REPOSIÇÃO DE ESTOQUE',
  'RETORNO DE LINHA',
  'NOVA CAMPANHA',
  'CORREÇÃO DE CADASTRO',
]

export const DEFAULT_SYSTEM_PARAMS: SystemParams = {
  precoMinimoInativacao: 25,
  prazoBloqueioCarrinhoMinutos: 30,
  avisoAntesExpiracaoMinutos: 5,
  valorMinimoPorCartao: 10,
  periodoAnaliseMinimoMeses: 1,
  periodoAnaliseMaximoMeses: 24,
}
