import { http } from './http'
import type { Address, CreditCard, TipoCupom } from '../models/types'

/* Sub-recursos do perfil do cliente: endereços (RF0026), cartões (RF0027)
   e cupons disponíveis (RF0037). */

export type RemoteCard = {
  id: string
  ultimosDigitos: string
  nomeTitular: string
  bandeira: string
  validade: string
  preferencial: boolean
}

export type RemoteCupom = {
  id: string
  tipo: TipoCupom
  codigo: string
  valor: number
  validade: string
}

export type AddressPayload = Omit<Address, 'id'>

export type CardPayload = {
  numero: string
  nomeTitular: string
  bandeira: string
  cvv: string
  validade: string
  preferencial: boolean
}

/* RN0023 - o id é gerado no backend */
export function toAddressPayload(address: Address): AddressPayload {
  return {
    nomeEndereco: address.nomeEndereco,
    tipos: address.tipos,
    tipoResidencia: address.tipoResidencia,
    tipoLogradouro: address.tipoLogradouro,
    logradouro: address.logradouro,
    numero: address.numero,
    bairro: address.bairro,
    cep: address.cep,
    cidade: address.cidade,
    estado: address.estado,
    pais: address.pais,
    observacoes: address.observacoes,
  }
}

/* RN0024 - o número vai só com dígitos (a máscara do formulário inclui espaços) */
export function toCardPayload(card: CreditCard): CardPayload {
  return {
    numero: card.numero.replace(/\D/g, ''),
    nomeTitular: card.nomeTitular,
    bandeira: card.bandeira,
    cvv: card.cvv,
    validade: card.validade,
    preferencial: card.preferencial,
  }
}

const base = (clienteId: string) => `/api/clientes/${clienteId}`

export const addressesApi = {
  listar: (clienteId: string) => http.get<Address[]>(`${base(clienteId)}/enderecos`),

  adicionar: (clienteId: string, address: Address) =>
    http.post<Address>(`${base(clienteId)}/enderecos`, toAddressPayload(address)),

  alterar: (clienteId: string, address: Address) =>
    http.put<Address>(`${base(clienteId)}/enderecos/${address.id}`, toAddressPayload(address)),

  excluir: (clienteId: string, enderecoId: string) =>
    http.delete<void>(`${base(clienteId)}/enderecos/${enderecoId}`),
}

export const cardsApi = {
  listar: (clienteId: string) => http.get<RemoteCard[]>(`${base(clienteId)}/cartoes`),

  adicionar: (clienteId: string, card: CreditCard) =>
    http.post<RemoteCard>(`${base(clienteId)}/cartoes`, toCardPayload(card)),

  definirPreferencial: (clienteId: string, cartaoId: string) =>
    http.patch<RemoteCard>(`${base(clienteId)}/cartoes/${cartaoId}/preferencial`),

  excluir: (clienteId: string, cartaoId: string) =>
    http.delete<void>(`${base(clienteId)}/cartoes/${cartaoId}`),
}

export const cuponsApi = {
  listarDisponiveis: (clienteId: string) => http.get<RemoteCupom[]>(`${base(clienteId)}/cupons`),
}

export const passwordApi = {
  alterar: (clienteId: string, senhaAtual: string, novaSenha: string, confirmacaoNovaSenha: string) =>
    http.patch<void>(`${base(clienteId)}/senha`, { senhaAtual, novaSenha, confirmacaoNovaSenha }),
}
