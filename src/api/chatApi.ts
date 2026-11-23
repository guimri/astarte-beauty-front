import { http } from './http'

/* RNF0044-IA - chatbot de recomendação (perfil cliente), preferências do
   cliente e acompanhamento do treinamento do modelo (administração) */

export type ProdutoSugerido = { id: string; nome: string; preco: number; categorias: string[] }

export type RespostaChat = {
  interacaoId: string
  resposta: string
  alertaSeguranca: string | null // orientação quando o pedido envolve risco
  produtos: ProdutoSugerido[]
  preferenciasSalvas: string[]
  modeloVersao: number | null
  modeloIa: string
}

export type MensagemAnterior = { autor: 'cliente' | 'assistente'; texto: string }

export type Preferencias = {
  preferencias: string[]
  opcoes: { categorias: string[]; indicacoes: string[] }
}

export type ModeloTreinado = {
  versao: number
  dataTreino: string
  motivo: 'INICIAL' | 'NOVOS_DADOS' | 'FEEDBACK' | 'PREFERENCIAS' | 'MANUAL'
  responsavel: string
  clientes: number
  produtos: number
  pedidos: number
  itensVendidos: number
  feedbacksUteis: number
  feedbacksNaoUteis: number
  preferencias: number
  amostras: number
  epocas: number
  dimensoes: number
  perdaInicial: number
  perdaFinal: number
  acuracia: number
  duracaoMs: number
}

export type AvaliacaoRegistrada = {
  interacaoId: string
  cliente: string
  email: string
  pergunta: string
  resposta: string
  produtosSugeridos: string[]
  util: boolean
  dataAvaliacao: string
  modeloVersao: number | null
}

export type RankingCliente = {
  clienteId: string
  nome: string
  email: string
  preferencias: string[]
  comprou: string[]
  recomendacoes: { produtoId: string; nome: string; categorias: string[]; pontuacao: number }[]
}

export const chatApi = {
  enviar: (mensagem: string, historico: MensagemAnterior[]) =>
    http.post<RespostaChat>('/api/chat/mensagens', { mensagem, historico }),

  avaliar: (interacaoId: string, util: boolean) =>
    http.patch<void>(`/api/chat/interacoes/${interacaoId}/avaliacao`, { util }),
}

export const preferenciasApi = {
  consultar: (clienteId: string) => http.get<Preferencias>(`/api/clientes/${clienteId}/preferencias`),

  alterar: (clienteId: string, preferencias: string[]) =>
    http.put<Preferencias>(`/api/clientes/${clienteId}/preferencias`, { preferencias }),
}

export const recomendacaoAdminApi = {
  modelos: () => http.get<ModeloTreinado[]>('/api/admin/recomendacao/modelos'),
  treinar: () => http.post<ModeloTreinado>('/api/admin/recomendacao/modelos/treinar', {}),
  avaliacoes: () => http.get<AvaliacaoRegistrada[]>('/api/admin/recomendacao/avaliacoes'),
  clientes: () => http.get<RankingCliente[]>('/api/admin/recomendacao/clientes'),
}
