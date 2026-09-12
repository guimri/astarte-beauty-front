/* RNF0031 / RNF0032 / RNF0033 - política e armazenamento de senha.
   O hash é uma simulação de front-end: nenhuma senha em texto puro é mantida
   no estado da aplicação. */

export type PasswordCheck = {
  valido: boolean
  erros: string[]
}

const SALT = 'astarte::'

export function hashPassword(senha: string): string {
  let hash = 0
  const entrada = SALT + senha

  for (let i = 0; i < entrada.length; i += 1) {
    hash = (hash << 5) - hash + entrada.charCodeAt(i)
    hash |= 0
  }

  return `ab$${Math.abs(hash).toString(16)}$${entrada.length.toString(16)}`
}

export function verifyPassword(senha: string, hash: string): boolean {
  return hashPassword(senha) === hash
}

/* RNF0031 - mínimo 8 caracteres, maiúsculas, minúsculas e caracteres especiais */
export function validatePasswordStrength(senha: string): PasswordCheck {
  const erros: string[] = []

  if (senha.length < 8) {
    erros.push('Ter pelo menos 8 caracteres')
  }
  if (!/[A-ZÀ-Ý]/.test(senha)) {
    erros.push('Conter ao menos uma letra maiúscula')
  }
  if (!/[a-zà-ý]/.test(senha)) {
    erros.push('Conter ao menos uma letra minúscula')
  }
  if (!/[^A-Za-zÀ-ÿ0-9]/.test(senha)) {
    erros.push('Conter ao menos um caractere especial')
  }

  return { valido: erros.length === 0, erros }
}

/* RNF0032 - confirmação de senha */
export function validatePasswordConfirmation(senha: string, confirmacao: string): boolean {
  return senha.length > 0 && senha === confirmacao
}
