import { http } from './http'

/* RNF0044-IA - chatbot de recomendação (perfil cliente) e preferências do
   cliente */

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
