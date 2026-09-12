/* Cadastro de clientes: RF0021 a RF0028, RN0021 a RN0027, RNF0031 a RNF0035. */

import type { Address, CreditCard, Cupom, Customer, Order, Telefone, TipoEndereco } from './types'
import { hashPassword, verifyPassword } from './SecurityModel'

/* RNF0035 - todo cliente recebe um código único */
export function generateCustomerCode(customers: Customer[]): string {
  const maior = customers.reduce((max, customer) => {
    const numero = Number(customer.codigo.replace(/\D/g, ''))
    return Number.isNaN(numero) ? max : Math.max(max, numero)
  }, 0)

  return `CLI-${String(maior + 1).padStart(4, '0')}`
}

export function findCustomerByCredentials(
  customers: Customer[],
  email: string,
  senha: string
): Customer | undefined {
  const encontrado = customers.find(
    (customer) => customer.email.toLowerCase() === email.trim().toLowerCase()
  )

  if (!encontrado || !encontrado.ativo || !verifyPassword(senha, encontrado.senhaHash)) {
    return undefined
  }

  return encontrado
}

export function emailJaCadastrado(customers: Customer[], email: string): boolean {
  return customers.some((customer) => customer.email.toLowerCase() === email.trim().toLowerCase())
}

export type CustomerInput = {
  nome: string
  genero: string
  dataNascimento: string
  cpf: string
  telefone: Telefone
  email: string
  senha: string
  endereco: Address
}

/* RN0026 - dados obrigatórios do cadastro de cliente */
export function validateCustomerInput(entrada: CustomerInput): string[] {
  const erros: string[] = []

  if (!entrada.nome.trim()) erros.push('Nome')
  if (!entrada.genero) erros.push('Gênero')
  if (!entrada.dataNascimento) erros.push('Data de nascimento')
  if (entrada.cpf.replace(/\D/g, '').length !== 11) erros.push('CPF válido')
  if (!entrada.telefone.tipo) erros.push('Tipo de telefone')
  if (entrada.telefone.ddd.replace(/\D/g, '').length < 2) erros.push('DDD')
  if (entrada.telefone.numero.replace(/\D/g, '').length < 8) erros.push('Número de telefone')
  if (!entrada.email.trim()) erros.push('E-mail')

  return erros.concat(validateAddress(entrada.endereco))
}

/* RN0023 - composição obrigatória do registro de endereços */
export function validateAddress(address: Address): string[] {
  const erros: string[] = []

  if (!address.nomeEndereco.trim()) erros.push('Nome do endereço')
  if (!address.tipoResidencia) erros.push('Tipo de residência')
  if (!address.tipoLogradouro) erros.push('Tipo de logradouro')
  if (!address.logradouro.trim()) erros.push('Logradouro')
  if (!address.numero.trim()) erros.push('Número')
  if (!address.bairro.trim()) erros.push('Bairro')
  if (address.cep.replace(/\D/g, '').length !== 8) erros.push('CEP válido')
  if (!address.cidade.trim()) erros.push('Cidade')
  if (!address.estado.trim()) erros.push('Estado')
  if (!address.pais.trim()) erros.push('País')
  if (address.tipos.length === 0) erros.push('Tipo do endereço (entrega e/ou cobrança)')

  return erros
}

/* RN0021 / RN0022 - ao menos um endereço de cobrança e um de entrega */
export function validateAddressCoverage(enderecos: Address[]): string[] {
  const erros: string[] = []

  if (!enderecos.some((endereco) => endereco.tipos.includes('COBRANCA'))) {
    erros.push('É obrigatório ao menos um endereço de cobrança.')
  }
  if (!enderecos.some((endereco) => endereco.tipos.includes('ENTREGA'))) {
    erros.push('É obrigatório ao menos um endereço de entrega.')
  }

  return erros
}

/* RN0024 / RN0025 - composição do cartão e bandeira registrada no sistema */
export function validateCreditCard(card: CreditCard, bandeirasPermitidas: string[]): string[] {
  const erros: string[] = []

  if (card.numero.replace(/\D/g, '').length < 13) erros.push('Número do cartão')
  if (!card.nomeTitular.trim()) erros.push('Nome impresso no cartão')
  if (!bandeirasPermitidas.includes(card.bandeira)) erros.push('Bandeira registrada no sistema')
  if (card.cvv.replace(/\D/g, '').length < 3) erros.push('Código de segurança')

  return erros
}

export function createCustomer(
  customers: Customer[],
  entrada: CustomerInput,
  perfil: Customer['perfil'] = 'CLIENTE'
): Customer {
  return {
    id: crypto.randomUUID(),
    codigo: generateCustomerCode(customers),
    perfil,
    nome: entrada.nome,
    genero: entrada.genero,
    dataNascimento: entrada.dataNascimento,
    cpf: entrada.cpf,
    telefone: entrada.telefone,
    email: entrada.email,
    senhaHash: hashPassword(entrada.senha),
    ativo: true,
    ranking: 0,
    enderecos: [entrada.endereco],
    cartoes: [],
    cupons: [],
  }
}

export function insertCustomer(customers: Customer[], customer: Customer): Customer[] {
  return [...customers, customer]
}

export function applyCustomerUpdate(
  customers: Customer[],
  id: string,
  data: Partial<Customer>
): Customer[] {
  return customers.map((customer) => (customer.id === id ? { ...customer, ...data } : customer))
}

/* RF0028 / RNF0034 - alteração de senha e de endereços sem editar o restante */
export function applyPasswordChange(
  customers: Customer[],
  id: string,
  novaSenha: string
): Customer[] {
  return applyCustomerUpdate(customers, id, { senhaHash: hashPassword(novaSenha) })
}

export function applyAddAddress(
  customers: Customer[],
  customerId: string,
  address: Address
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? { ...customer, enderecos: [...customer.enderecos, address] }
      : customer
  )
}

export function applyUpdateAddress(
  customers: Customer[],
  customerId: string,
  address: Address
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? {
          ...customer,
          enderecos: customer.enderecos.map((item) => (item.id === address.id ? address : item)),
        }
      : customer
  )
}

export function applyRemoveAddress(
  customers: Customer[],
  customerId: string,
  addressId: string
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? { ...customer, enderecos: customer.enderecos.filter((item) => item.id !== addressId) }
      : customer
  )
}

/* RF0027 - deve haver um cartão configurado como preferencial */
export function applyAddCard(
  customers: Customer[],
  customerId: string,
  card: CreditCard
): Customer[] {
  return customers.map((customer) => {
    if (customer.id !== customerId) {
      return customer
    }

    const primeiro = customer.cartoes.length === 0
    const novoCartao: CreditCard = { ...card, preferencial: card.preferencial || primeiro }
    const cartoes = novoCartao.preferencial
      ? customer.cartoes.map((item) => ({ ...item, preferencial: false }))
      : customer.cartoes

    return { ...customer, cartoes: [...cartoes, novoCartao] }
  })
}

export function applySetPreferredCard(
  customers: Customer[],
  customerId: string,
  cardId: string
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? {
          ...customer,
          cartoes: customer.cartoes.map((card) => ({
            ...card,
            preferencial: card.id === cardId,
          })),
        }
      : customer
  )
}

export function applyRemoveCard(
  customers: Customer[],
  customerId: string,
  cardId: string
): Customer[] {
  return customers.map((customer) => {
    if (customer.id !== customerId) {
      return customer
    }

    const restantes = customer.cartoes.filter((card) => card.id !== cardId)
    const aindaTemPreferencial = restantes.some((card) => card.preferencial)

    return {
      ...customer,
      cartoes:
        restantes.length > 0 && !aindaTemPreferencial
          ? restantes.map((card, index) => ({ ...card, preferencial: index === 0 }))
          : restantes,
    }
  })
}

export function applyAddCupom(
  customers: Customer[],
  customerId: string,
  cupom: Cupom
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId ? { ...customer, cupons: [...customer.cupons, cupom] } : customer
  )
}

export function applyMarkCuponsAsUsed(
  customers: Customer[],
  customerId: string,
  cupomIds: string[]
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? {
          ...customer,
          cupons: customer.cupons.map((cupom) =>
            cupomIds.includes(cupom.id) ? { ...cupom, usado: true } : cupom
          ),
        }
      : customer
  )
}

/* RN0027 - ranking numérico com base no perfil de compra do cliente */
export function calculateRanking(customerId: string, orders: Order[]): number {
  const efetivadas = orders.filter(
    (order) =>
      order.customerId === customerId &&
      ['APROVADA', 'EM TRANSPORTE', 'ENTREGUE', 'EM TROCA', 'TROCA AUTORIZADA', 'TROCADO'].includes(
        order.status
      )
  )

  if (efetivadas.length === 0) {
    return 0
  }

  const valorTotal = efetivadas.reduce((soma, order) => soma + order.total, 0)
  const ticketMedio = valorTotal / efetivadas.length

  /* pontuação simples e estável: volume de compras + valor movimentado */
  const pontos = efetivadas.length * 10 + valorTotal / 50 + ticketMedio / 25

  return Math.min(100, Math.round(pontos))
}

export function applyRankingRecalculation(customers: Customer[], orders: Order[]): Customer[] {
  return customers.map((customer) => ({
    ...customer,
    ranking: calculateRanking(customer.id, orders),
  }))
}

export type CustomerFilter = {
  texto?: string
  somenteAtivos?: boolean
  rankingMinimo?: number | null
}

/* RF0024 - consulta de clientes por filtro combinado ou isolado */
export function filterCustomers(customers: Customer[], filtro: CustomerFilter): Customer[] {
  return customers.filter((customer) => {
    if (filtro.somenteAtivos && !customer.ativo) {
      return false
    }

    if (filtro.rankingMinimo != null && customer.ranking < filtro.rankingMinimo) {
      return false
    }

    if (filtro.texto && filtro.texto.trim()) {
      const alvo = `${customer.nome} ${customer.email} ${customer.cpf} ${customer.codigo} ${customer.telefone.ddd}${customer.telefone.numero}`.toLowerCase()
      if (!alvo.includes(filtro.texto.trim().toLowerCase())) {
        return false
      }
    }

    return true
  })
}

export function isAdmin(customer: Customer | null): boolean {
  return customer?.perfil === 'ADMINISTRADOR' || customer?.perfil === 'GERENTE'
}

export function isGerente(customer: Customer | null): boolean {
  return customer?.perfil === 'GERENTE'
}

/* Fábricas de objetos de domínio usadas pelos formulários (RN0023 / RN0024) */
export function createEmptyAddress(
  tipos: TipoEndereco[] = ['ENTREGA', 'COBRANCA']
): Address {
  return {
    id: crypto.randomUUID(),
    nomeEndereco: '',
    tipos,
    tipoResidencia: '',
    tipoLogradouro: '',
    logradouro: '',
    numero: '',
    bairro: '',
    cep: '',
    cidade: '',
    estado: '',
    pais: 'Brasil',
    observacoes: '',
  }
}

export function createEmptyCard(): CreditCard {
  return {
    id: crypto.randomUUID(),
    numero: '',
    nomeTitular: '',
    bandeira: '',
    cvv: '',
    validade: '',
    preferencial: false,
  }
}
