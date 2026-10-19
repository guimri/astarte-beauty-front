/* Controller de apoio: notificações (RN0032, RN0044, RN0046), log de transações
   (RNF0012), parâmetros do sistema e recomendação personalizada (RNF0044-IA). */

import { useAppStore } from './AppStoreContext'
import type { LogEntry, SystemParams } from '../models/types'
import {
  applyMarkAllAsRead,
  countUnread,
  getCustomerNotifications,
} from '../models/NotificationModel'
import { filterLogs, getLogEntities, type LogFilter } from '../models/LogModel'
import {
  applyFeedback,
  buildProfile,
  buildSalesPopularity,
  getRecommendations,
} from '../models/RecommendationModel'
import { generateBotResponse, type ChatContext } from '../models/ChatbotModel'
import type { ActionResult } from './useSessionController'
import { notificationsApi, paramsApi } from '../api/supportApi'
import { mensagemDoErro } from '../api/http'

export function useSupportController() {
  const {
    notifications,
    setNotifications,
    logs,
    systemParams,
    setSystemParams,
    chatFeedback,
    setChatFeedback,
    preferencias,
    setPreferencias,
    loggedInCustomer,
    products,
    orders,
  } = useAppStore()

  const minhasNotificacoes = loggedInCustomer
    ? getCustomerNotifications(notifications, loggedInCustomer.id)
    : []

  function markNotificationsRead() {
    if (loggedInCustomer) {
      setNotifications((prev) => applyMarkAllAsRead(prev, loggedInCustomer.id))
      notificationsApi.marcarComoLidas(loggedInCustomer.id).catch(() => {
        /* a marcação local vale até a próxima leitura da API */
      })
    }
  }

  function searchLogs(filtro: LogFilter): LogEntry[] {
    return filterLogs(logs, filtro)
  }

  async function updateSystemParams(params: SystemParams): Promise<ActionResult> {
    const erros: string[] = []

    if (params.precoMinimoInativacao < 0) erros.push('O preço mínimo de inativação não pode ser negativo.')
    if (params.prazoBloqueioCarrinhoMinutos < 1) erros.push('O prazo de bloqueio deve ser de ao menos 1 minuto.')
    if (params.avisoAntesExpiracaoMinutos < 1) erros.push('O aviso de expiração deve ser de ao menos 1 minuto.')
    if (params.avisoAntesExpiracaoMinutos >= params.prazoBloqueioCarrinhoMinutos) {
      erros.push('O aviso precisa ocorrer antes do fim do prazo de bloqueio.')
    }
    if (params.valorMinimoPorCartao <= 0) erros.push('O valor mínimo por cartão deve ser maior que zero.')
    if (params.periodoAnaliseMinimoMeses < 1) erros.push('O período mínimo de análise deve ser de ao menos 1 mês.')
    if (params.periodoAnaliseMaximoMeses < params.periodoAnaliseMinimoMeses) {
      erros.push('O período máximo de análise deve ser maior ou igual ao mínimo.')
    }

    if (erros.length > 0) {
      return { ok: false, erros }
    }

    try {
      setSystemParams(await paramsApi.alterar(params)) // log registrado no backend (RNF0012)
      return { ok: true, erros: [], mensagem: 'Parâmetros atualizados.' }
    } catch (erro) {
      return { ok: false, erros: [mensagemDoErro(erro)] }
    }
  }

  /* RNF0044-IA - recomendações personalizadas e conversa com o assistente */
  function buildChatContext(): ChatContext {
    return {
      products,
      orders,
      customerId: loggedInCustomer?.id ?? null,
      nomeCliente: loggedInCustomer?.nome ?? null,
      preferencias,
      feedback: chatFeedback,
    }
  }

  function askAssistant(mensagem: string) {
    return generateBotResponse(mensagem, buildChatContext())
  }

  function recommendForCustomer(limite = 4) {
    const perfil = loggedInCustomer
      ? buildProfile(loggedInCustomer.id, orders)
      : { afinidadeCategoria: {}, marcasFrequentes: [], ticketMedio: 0, totalCompras: 0 }

    return getRecommendations(
      products,
      perfil,
      buildSalesPopularity(orders),
      chatFeedback,
      preferencias,
      limite
    )
  }

  /* RNF0044-IA item 3 - o feedback do usuário realimenta o modelo */
  function registerFeedback(categorias: string[], positivo: boolean) {
    setChatFeedback((prev) => applyFeedback(prev, categorias, positivo))
  }

  function togglePreferencia(preferencia: string) {
    setPreferencias((prev) =>
      prev.includes(preferencia)
        ? prev.filter((item) => item !== preferencia)
        : [...prev, preferencia]
    )
  }

  return {
    notificacoes: minhasNotificacoes,
    naoLidas: loggedInCustomer ? countUnread(notifications, loggedInCustomer.id) : 0,
    markNotificationsRead,
    logs,
    searchLogs,
    entidadesLog: getLogEntities(logs),
    systemParams,
    updateSystemParams,
    askAssistant,
    recommendForCustomer,
    registerFeedback,
    preferencias,
    togglePreferencia,
  }
}
