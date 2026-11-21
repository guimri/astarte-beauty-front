/* Controller de apoio: notificações (RN0032, RN0044, RN0046), log de transações
   (RNF0012) e parâmetros do sistema. O chatbot de recomendação (RNF0044-IA) fica
   em useChatController. */

import { useAppStore } from './AppStoreContext'
import type { LogEntry, SystemParams } from '../models/types'
import {
  applyMarkAllAsRead,
  countUnread,
  getCustomerNotifications,
} from '../models/NotificationModel'
import { filterLogs, getLogEntities, type LogFilter } from '../models/LogModel'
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
    loggedInCustomer,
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

  return {
    notificacoes: minhasNotificacoes,
    naoLidas: loggedInCustomer ? countUnread(notifications, loggedInCustomer.id) : 0,
    markNotificationsRead,
    logs,
    searchLogs,
    entidadesLog: getLogEntities(logs),
    systemParams,
    updateSystemParams,
  }
}
