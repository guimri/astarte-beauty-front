import { http } from './http'
import type { Address, Perfil, Telefone } from '../models/types'

/* Espelha o CustomerResponse do backend. Não inclui cartoes/cupons ainda,
   pois esses sub-recursos serão construídos numa próxima etapa (RF0026/RF0027). */
export type RemoteCustomer = {
  id: string
  codigo: string
  perfil: Perfil
  nome: string
  genero: string
  dataNascimento: string
  cpf: string
  telefone: Telefone
  email: string
  ativo: boolean
  ranking: number
  enderecos: Address[]
}

export type CustomerCreatePayload = {
  genero: string
  nome: string
  dataNascimento: string
  cpf: string
  telefone: Telefone
  email: string
  senha: string
  confirmacaoSenha: string
  enderecos: Address[]
}

export type CustomerUpdatePayload = {
  genero: string
  nome: string
  dataNascimento: string
  telefone: Telefone
  email: string
}

export type CustomerSearchFilters = {
  nome?: string
  email?: string
  cpf?: string
  codigo?: string
  ativo?: boolean
}

function toQueryString(filters: CustomerSearchFilters): string {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== '') {
      params.append(chave, String(valor))
    }
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

export const customersApi = {
  criar: (payload: CustomerCreatePayload) => http.post<RemoteCustomer>('/api/clientes', payload),

  buscar: (filters: CustomerSearchFilters = {}) =>
    http.get<RemoteCustomer[]>(`/api/clientes${toQueryString(filters)}`),

  buscarPorId: (id: string) => http.get<RemoteCustomer>(`/api/clientes/${id}`),

  alterar: (id: string, payload: CustomerUpdatePayload) =>
    http.put<RemoteCustomer>(`/api/clientes/${id}`, payload),

  inativar: (id: string) => http.patch<RemoteCustomer>(`/api/clientes/${id}/inativar`),

  excluir: (id: string) => http.delete<void>(`/api/clientes/${id}`),
}