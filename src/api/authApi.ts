import { http } from './http'
import type { RemoteCustomer } from './CustomersApi'

export type LoginResponse = {
  token: string
  customer: RemoteCustomer
}

export const authApi = {
  login: (email: string, senha: string) => http.post<LoginResponse>('/api/auth/login', { email, senha }),

  /* usuário do token salvo: restaura a sessão depois de recarregar a página */
  usuarioAtual: () => http.get<RemoteCustomer>('/api/auth/me'),
}