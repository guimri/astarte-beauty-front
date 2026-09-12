/* Controller de sessão e cadastro de clientes.
   RF0021 a RF0028, RN0021 a RN0027, RNF0031 a RNF0035. */

import { useAppStore } from './AppStoreContext'
import type { Address, CreditCard, Customer } from '../models/types'
import { BANDEIRAS } from '../models/DomainData'
import {
  applyAddAddress,
  applyAddCard,
  applyCustomerUpdate,
  applyPasswordChange,
  applyRemoveAddress,
  applyRemoveCard,
  applySetPreferredCard,
  applyUpdateAddress,
  createCustomer,
  emailJaCadastrado,
  filterCustomers,
  findCustomerByCredentials,
  insertCustomer,
  isAdmin,
  isGerente,
  validateAddress,
  validateAddressCoverage,
  validateCreditCard,
  validateCustomerInput,
  type CustomerFilter,
  type CustomerInput,
} from '../models/CustomerModel'
import {
  validatePasswordConfirmation,
  validatePasswordStrength,
  verifyPassword,
} from '../models/SecurityModel'

export type ActionResult = {
  ok: boolean
  erros: string[]
  mensagem?: string
}

const sucesso = (mensagem?: string): ActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): ActionResult => ({ ok: false, erros })

export function useSessionController() {
  const store = useAppStore()
  const { customers, setCustomers, loggedInCustomer, setLoggedInCustomerId, log } = store

  function login(email: string, senha: string): ActionResult {
    const encontrado = findCustomerByCredentials(customers, email, senha)

    if (!encontrado) {
      return falha(['E-mail ou senha inválidos, ou cadastro inativo.'])
    }

    setLoggedInCustomerId(encontrado.id)
    return sucesso(`Bem-vindo(a), ${encontrado.nome}.`)
  }

  function logout() {
    setLoggedInCustomerId(null)
  }

  /* RF0021 + RN0021/RN0022/RN0026 + RNF0031/RNF0032/RNF0033 */
  function register(entrada: CustomerInput, confirmacaoSenha: string): ActionResult {
    const erros: string[] = []

    const obrigatorios = validateCustomerInput(entrada)
    if (obrigatorios.length > 0) {
      erros.push(`Campos obrigatórios pendentes: ${obrigatorios.join(', ')}.`)
    }

    if (emailJaCadastrado(customers, entrada.email)) {
      erros.push('Já existe um cadastro com este e-mail.')
    }

    const forca = validatePasswordStrength(entrada.senha)
    if (!forca.valido) {
      erros.push(`A senha deve: ${forca.erros.join('; ').toLowerCase()}.`)
    }

    if (!validatePasswordConfirmation(entrada.senha, confirmacaoSenha)) {
      erros.push('A confirmação de senha não confere.')
    }

    erros.push(...validateAddressCoverage([entrada.endereco]))

    if (erros.length > 0) {
      return falha(erros)
    }

    const novo = createCustomer(customers, entrada)
    setCustomers((prev) => insertCustomer(prev, novo))
    log('Cliente', 'INSERCAO', `Cadastro do cliente ${novo.nome} (${novo.codigo})`, {
      id: novo.id,
      email: novo.email,
    })

    return sucesso('Cadastro realizado com sucesso. Faça login para continuar.')
  }

  /* RF0022 - alteração de dados cadastrais */
  function updateCustomer(id: string, data: Partial<Customer>): ActionResult {
    setCustomers((prev) => applyCustomerUpdate(prev, id, data))
    log('Cliente', 'ALTERACAO', `Alteração de dados do cliente ${id}`, data)
    return sucesso('Dados atualizados.')
  }

  /* RF0028 + RNF0031/RNF0032 - alteração apenas de senha */
  function changePassword(
    id: string,
    senhaAtual: string,
    novaSenha: string,
    confirmacao: string
  ): ActionResult {
    const customer = customers.find((item) => item.id === id)

    if (!customer) {
      return falha(['Cliente não encontrado.'])
    }

    if (!verifyPassword(senhaAtual, customer.senhaHash)) {
      return falha(['A senha atual está incorreta.'])
    }

    const forca = validatePasswordStrength(novaSenha)
    if (!forca.valido) {
      return falha([`A nova senha deve: ${forca.erros.join('; ').toLowerCase()}.`])
    }

    if (!validatePasswordConfirmation(novaSenha, confirmacao)) {
      return falha(['A confirmação da nova senha não confere.'])
    }

    setCustomers((prev) => applyPasswordChange(prev, id, novaSenha))
    log('Cliente', 'ALTERACAO', `Alteração de senha do cliente ${customer.codigo}`, {
      id,
      campo: 'senha',
    })

    return sucesso('Senha alterada com sucesso.')
  }

  /* RF0023 - inativação de cliente */
  function toggleCustomerActive(id: string): ActionResult {
    const customer = customers.find((item) => item.id === id)
    if (!customer) {
      return falha(['Cliente não encontrado.'])
    }

    setCustomers((prev) => applyCustomerUpdate(prev, id, { ativo: !customer.ativo }))
    log(
      'Cliente',
      'ALTERACAO',
      `${customer.ativo ? 'Inativação' : 'Ativação'} do cliente ${customer.codigo}`,
      { id, ativo: !customer.ativo }
    )

    if (customer.ativo && store.loggedInCustomerId === id) {
      setLoggedInCustomerId(null)
    }

    return sucesso(customer.ativo ? 'Cliente inativado.' : 'Cliente ativado.')
  }

  /* RF0026 + RNF0034 - endereços de entrega/cobrança */
  function addAddress(customerId: string, address: Address): ActionResult {
    const erros = validateAddress(address)
    if (erros.length > 0) {
      return falha([`Campos obrigatórios pendentes: ${erros.join(', ')}.`])
    }

    setCustomers((prev) => applyAddAddress(prev, customerId, address))
    log('Endereço', 'INSERCAO', `Novo endereço "${address.nomeEndereco}"`, address)
    return sucesso('Endereço cadastrado.')
  }

  function updateAddress(customerId: string, address: Address): ActionResult {
    const erros = validateAddress(address)
    if (erros.length > 0) {
      return falha([`Campos obrigatórios pendentes: ${erros.join(', ')}.`])
    }

    const customer = customers.find((item) => item.id === customerId)
    const resultantes =
      customer?.enderecos.map((item) => (item.id === address.id ? address : item)) ?? []
    const cobertura = validateAddressCoverage(resultantes)

    if (cobertura.length > 0) {
      return falha(cobertura)
    }

    setCustomers((prev) => applyUpdateAddress(prev, customerId, address))
    log('Endereço', 'ALTERACAO', `Alteração do endereço "${address.nomeEndereco}"`, address)
    return sucesso('Endereço atualizado.')
  }

  function removeAddress(customerId: string, addressId: string): ActionResult {
    const customer = customers.find((item) => item.id === customerId)
    const restantes = customer?.enderecos.filter((item) => item.id !== addressId) ?? []
    const cobertura = validateAddressCoverage(restantes)

    if (cobertura.length > 0) {
      return falha(cobertura)
    }

    setCustomers((prev) => applyRemoveAddress(prev, customerId, addressId))
    log('Endereço', 'ALTERACAO', `Remoção de endereço do cliente ${customerId}`, { addressId })
    return sucesso('Endereço removido.')
  }

  /* RF0027 + RN0024/RN0025 - cartões de crédito */
  function addCard(customerId: string, card: CreditCard): ActionResult {
    const erros = validateCreditCard(card, BANDEIRAS)
    if (erros.length > 0) {
      return falha([`Campos obrigatórios pendentes: ${erros.join(', ')}.`])
    }

    setCustomers((prev) => applyAddCard(prev, customerId, card))
    log('Cartão', 'INSERCAO', `Novo cartão ${card.bandeira} final ${card.numero.slice(-4)}`, {
      customerId,
      bandeira: card.bandeira,
      final: card.numero.slice(-4),
    })
    return sucesso('Cartão cadastrado.')
  }

  function setPreferredCard(customerId: string, cardId: string): ActionResult {
    setCustomers((prev) => applySetPreferredCard(prev, customerId, cardId))
    log('Cartão', 'ALTERACAO', 'Definição de cartão preferencial', { customerId, cardId })
    return sucesso('Cartão preferencial atualizado.')
  }

  function removeCard(customerId: string, cardId: string): ActionResult {
    setCustomers((prev) => applyRemoveCard(prev, customerId, cardId))
    log('Cartão', 'ALTERACAO', 'Remoção de cartão', { customerId, cardId })
    return sucesso('Cartão removido.')
  }

  /* RF0024 - consulta de clientes */
  function searchCustomers(filtro: CustomerFilter) {
    return filterCustomers(customers, filtro)
  }

  function findCustomer(id?: string) {
    return customers.find((customer) => customer.id === id)
  }

  return {
    customers,
    loggedInCustomer,
    isAdmin: isAdmin(loggedInCustomer),
    isGerente: isGerente(loggedInCustomer),
    login,
    logout,
    register,
    updateCustomer,
    changePassword,
    toggleCustomerActive,
    addAddress,
    updateAddress,
    removeAddress,
    addCard,
    setPreferredCard,
    removeCard,
    searchCustomers,
    findCustomer,
  }
}
