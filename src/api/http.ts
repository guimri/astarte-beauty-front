/* endereço da API: VITE_API_URL no .env (ver .env.example), lido no build */
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/* RNF0033 - token JWT da sessão. Fica também no sessionStorage da aba, para a
   sessão sobreviver ao recarregar a página (F5); some ao fechar a aba ou sair
   da conta, e vale até expirar no backend (astarte.jwt.expiration-minutes). */
const CHAVE_TOKEN = 'astarte.token'

function lerTokenSalvo(): string | null {
  try {
    return sessionStorage.getItem(CHAVE_TOKEN)
  } catch {
    return null // armazenamento bloqueado: a sessão fica só em memória
  }
}

let authToken: string | null = lerTokenSalvo()

export function setAuthToken(token: string | null) {
  authToken = token
  try {
    if (token) {
      sessionStorage.setItem(CHAVE_TOKEN, token)
    } else {
      sessionStorage.removeItem(CHAVE_TOKEN)
    }
  } catch {
    /* armazenamento bloqueado: a sessão fica só em memória */
  }
}

/* há uma sessão anterior a restaurar (token salvo ao recarregar a página) */
export function temTokenSalvo(): boolean {
  return authToken !== null
}

export function tokenAtual(): string | null {
  return authToken
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) {
    return undefined as T
  }

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const mensagem = body?.erro ?? 'Erro inesperado ao comunicar com o servidor.'
    throw new ApiError(response.status, mensagem)
  }

  return body as T
}

/* mensagem pronta para exibir no Feedback a partir de um erro de chamada à API */
export function mensagemDoErro(erro: unknown, padrao = 'Não foi possível comunicar com o servidor.'): string {
  return erro instanceof ApiError ? erro.message : padrao
}

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(data) }),
  put: <T>(path: string, data: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(data) }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PATCH', body: data ? JSON.stringify(data) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}