/* Controller de sessão e cadastro de clientes.
   RF0021 a RF0028, RN0021 a RN0027, RNF0031 a RNF0035.
   Login, dados cadastrais, senha, endereços, cartões e cupons do cliente
   logado já falam com o backend; após cada escrita o perfil é recarregado da
   API (refreshProfile), então a fonte da verdade é sempre o servidor. */

import { useAppStore } from './AppStoreContext'
import type { Address, CreditCard, Cupom, Customer } from '../models/types'
import { BANDEIRAS } from '../models/DomainData'
import { authApi } from '../api/authApi'
import { mensagemDoErro, setAuthToken, tokenAtual } from '../api/http'
import { customersApi, type RemoteCustomer } from '../api/CustomersApi'
import {
  addressesApi,
  cardsApi,
  cuponsApi,
  passwordApi,
  type RemoteCard,
  type RemoteCupom,
} from '../api/profileApi'
import {
  applyCustomerUpdate,
  createCustomer,
  emailJaCadastrado,
  filterCustomers,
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
} from '../models/SecurityModel'

/* RN0025 - o backend guarda a bandeira no formato do enum (AMERICAN_EXPRESS);
   na tela usamos o nome cadastrado em DomainData (American Express). */
export function bandeiraParaExibicao(bandeira: string): string {
  const normalizar = (valor: string) => valor.toUpperCase().replace(/ /g, '_')
  return BANDEIRAS.find((item) => normalizar(item) === normalizar(bandeira)) ?? bandeira
}

/* O cartão volta da API só com os 4 últimos dígitos (o número completo e o
   CVV nunca saem do servidor); o número fica mascarado para as telas. */
function toLocalCard(remoto: RemoteCard): CreditCard {
  return {
    id: remoto.id,
    numero: `**** **** **** ${remoto.ultimosDigitos}`,
    nomeTitular: remoto.nomeTitular,
    bandeira: bandeiraParaExibicao(remoto.bandeira),
    cvv: '',
    validade: remoto.validade,
    preferencial: remoto.preferencial,
  }
}

function toLocalCupom(remoto: RemoteCupom, customerId: string): Cupom {
  return { ...remoto, customerId, usado: false, dataGeracao: '' }
}

/* Converte o formato que o backend devolve para o formato que o resto da
   aplicação espera. senhaHash fica vazio: a senha só é conferida no servidor. */
function toLocalCustomer(remoto: RemoteCustomer, cartoes: RemoteCard[], cupons: RemoteCupom[]): Customer {
  return {
    ...remoto,
    senhaHash: '',
    cartoes: cartoes.map(toLocalCard),
    cupons: cupons.map((cupom) => toLocalCupom(cupom, remoto.id)),
  }
}

export type ActionResult = {
  ok: boolean
  erros: string[]
  mensagem?: string
}

const sucesso = (mensagem?: string): ActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): ActionResult => ({ ok: false, erros })

export function useSessionController() {
  const store = useAppStore()
  const { customers, setCustomers, loggedInCustomer, setLoggedInCustomerId, setRestaurandoSessao, log } = store

  function upsertCustomer(cliente: Customer) {
    setCustomers((prev) => [...prev.filter((item) => item.id !== cliente.id), cliente])
  }

  async function carregarPerfil(remoto: RemoteCustomer) {
    const [cartoes, cupons] = await Promise.all([
      cardsApi.listar(remoto.id),
      cuponsApi.listarDisponiveis(remoto.id),
    ])
    upsertCustomer(toLocalCustomer(remoto, cartoes, cupons))
  }

  /* recarrega do backend dados, endereços, cartões e cupons do cliente logado */
  async function refreshProfile(): Promise<void> {
    if (!loggedInCustomer) {
      return
    }
    await carregarPerfil(await customersApi.buscarPorId(loggedInCustomer.id))
  }

  /* executa uma escrita no backend e, se der certo, recarrega o perfil */
  async function escreverNoPerfil(operacao: () => Promise<unknown>, mensagem: string): Promise<ActionResult> {
    try {
      await operacao()
      await refreshProfile()
      return sucesso(mensagem)
    } catch (erro) {
      return falha([mensagemDoErro(erro)])
    }
  }

  async function login(email: string, senha: string): Promise<ActionResult> {
    try {
      const resposta = await authApi.login(email, senha)

      setAuthToken(resposta.token)
      await carregarPerfil(resposta.customer)
      setLoggedInCustomerId(resposta.customer.id)
      setRestaurandoSessao(false)

      return sucesso(`Bem-vindo(a), ${resposta.customer.nome}.`)
    } catch (erro) {
      setAuthToken(null)
      return falha([mensagemDoErro(erro, 'Não foi possível entrar. Tente novamente.')])
    }
  }

  /* RNF0033 - depois de recarregar a página (F5), refaz a sessão a partir do
     token salvo; token vencido ou cadastro inativo voltam ao estado deslogado */
  async function restaurarSessao(): Promise<void> {
    const tokenRestaurado = tokenAtual()
    // se outro login acontecer durante a restauração, a sessão nova prevalece
    const aindaEhAMesmaSessao = () => tokenAtual() === tokenRestaurado
    try {
      const remoto = await authApi.usuarioAtual()
      if (aindaEhAMesmaSessao()) {
        await carregarPerfil(remoto)
        if (aindaEhAMesmaSessao()) {
          setLoggedInCustomerId(remoto.id)
        }
      }
    } catch {
      if (aindaEhAMesmaSessao()) {
        setAuthToken(null)
      }
    } finally {
      setRestaurandoSessao(false)
    }
  }

  function logout() {
    setAuthToken(null)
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
  function updateCustomer(id: string, data: Partial<Customer>): Promise<ActionResult> {
    const atual = customers.find((item) => item.id === id)
    if (!atual) {
      return Promise.resolve(falha(['Cliente não encontrado.']))
    }

    const dados = { ...atual, ...data }
    return escreverNoPerfil(
      () =>
        customersApi.alterar(id, {
          genero: dados.genero,
          nome: dados.nome,
          dataNascimento: dados.dataNascimento,
          telefone: dados.telefone,
          email: dados.email,
        }),
      'Dados atualizados.'
    )
  }

  /* RF0028 + RNF0031/RNF0032 - alteração apenas de senha (conferida no backend) */
  function changePassword(
    id: string,
    senhaAtual: string,
    novaSenha: string,
    confirmacao: string
  ): Promise<ActionResult> {
    const forca = validatePasswordStrength(novaSenha)
    if (!forca.valido) {
      return Promise.resolve(falha([`A nova senha deve: ${forca.erros.join('; ').toLowerCase()}.`]))
    }
    if (!validatePasswordConfirmation(novaSenha, confirmacao)) {
      return Promise.resolve(falha(['A confirmação da nova senha não confere.']))
    }

    return escreverNoPerfil(
      () => passwordApi.alterar(id, senhaAtual, novaSenha, confirmacao),
      'Senha alterada com sucesso.'
    )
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

  /* RF0026 + RNF0034 - endereços de entrega/cobrança.
     RN0021/RN0022 (manter ao menos um de cada tipo) são garantidas no backend. */
  function addAddress(customerId: string, address: Address): Promise<ActionResult> {
    const erros = validateAddress(address)
    if (erros.length > 0) {
      return Promise.resolve(falha([`Campos obrigatórios pendentes: ${erros.join(', ')}.`]))
    }
    return escreverNoPerfil(() => addressesApi.adicionar(customerId, address), 'Endereço cadastrado.')
  }

  function updateAddress(customerId: string, address: Address): Promise<ActionResult> {
    const erros = validateAddress(address)
    if (erros.length > 0) {
      return Promise.resolve(falha([`Campos obrigatórios pendentes: ${erros.join(', ')}.`]))
    }
    return escreverNoPerfil(() => addressesApi.alterar(customerId, address), 'Endereço atualizado.')
  }

  function removeAddress(customerId: string, addressId: string): Promise<ActionResult> {
    return escreverNoPerfil(() => addressesApi.excluir(customerId, addressId), 'Endereço removido.')
  }

  /* RF0027 + RN0024/RN0025 - cartões de crédito */
  function addCard(customerId: string, card: CreditCard): Promise<ActionResult> {
    const erros = validateCreditCard(card, BANDEIRAS)
    if (erros.length > 0) {
      return Promise.resolve(falha([`Campos obrigatórios pendentes: ${erros.join(', ')}.`]))
    }
    return escreverNoPerfil(() => cardsApi.adicionar(customerId, card), 'Cartão cadastrado.')
  }

  function setPreferredCard(customerId: string, cardId: string): Promise<ActionResult> {
    return escreverNoPerfil(
      () => cardsApi.definirPreferencial(customerId, cardId),
      'Cartão preferencial atualizado.'
    )
  }

  function removeCard(customerId: string, cardId: string): Promise<ActionResult> {
    return escreverNoPerfil(() => cardsApi.excluir(customerId, cardId), 'Cartão removido.')
  }

  /* RF0024 - consulta de clientes */
  function searchCustomers(filtro: CustomerFilter) {
    return filterCustomers(customers, filtro)
  }

  function findCustomer(id?: string) {
    return customers.find((customer) => customer.id === id)
  }

  return {
    restaurarSessao,
    customers,
    loggedInCustomer,
    isAdmin: isAdmin(loggedInCustomer),
    isGerente: isGerente(loggedInCustomer),
    login,
    logout,
    refreshProfile,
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