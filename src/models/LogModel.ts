/* RNF0012 - log de transação: toda operação de escrita registra data, hora,
   usuário responsável e os dados alterados. */

import type { LogEntry } from './types'

export function createLogEntry(
  usuario: string,
  entidade: string,
  operacao: LogEntry['operacao'],
  descricao: string,
  dados: unknown
): LogEntry {
  const agora = new Date()

  return {
    id: crypto.randomUUID(),
    data: agora.toLocaleDateString('pt-BR'),
    hora: agora.toLocaleTimeString('pt-BR'),
    usuario,
    entidade,
    operacao,
    descricao,
    dados: safeStringify(dados),
  }
}

function safeStringify(dados: unknown): string {
  try {
    return JSON.stringify(dados)
  } catch {
    return String(dados)
  }
}

export function insertLog(logs: LogEntry[], entry: LogEntry): LogEntry[] {
  return [entry, ...logs].slice(0, 500)
}

export type LogFilter = {
  texto?: string
  entidade?: string
  operacao?: LogEntry['operacao'] | ''
}

export function filterLogs(logs: LogEntry[], filtro: LogFilter): LogEntry[] {
  return logs.filter((log) => {
    if (filtro.entidade && log.entidade !== filtro.entidade) {
      return false
    }
    if (filtro.operacao && log.operacao !== filtro.operacao) {
      return false
    }
    if (filtro.texto && filtro.texto.trim()) {
      const alvo = `${log.usuario} ${log.entidade} ${log.descricao} ${log.dados}`.toLowerCase()
      if (!alvo.includes(filtro.texto.trim().toLowerCase())) {
        return false
      }
    }
    return true
  })
}

export function getLogEntities(logs: LogEntry[]): string[] {
  return Array.from(new Set(logs.map((log) => log.entidade))).sort()
}
