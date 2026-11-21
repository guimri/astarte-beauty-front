/* Comandos de apoio aos testes da análise gráfica de vendas (RF0055 a RF0057,
   RNF0043, RNF0011). Os testes usam a massa de vendas de nov/2025 em diante,
   criada pelo fluxo real da loja com "npm run massa:analise"
   (scripts/massaAnaliseVendas.mjs). A consulta sob teste é feita pela tela de
   análise. */

import { brl } from './vendas'

export type TotaisDaBase = Record<string, number> // chave "categoria|AAAA-MM"
export type CompraForaDoGrafico = {
  pedidoId: string
  numero: string
  status: string
  email: string
  mes: string // AAAA-MM
  categoria: string
  valor: number
}

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`

export function totalNaBase(totais: TotaisDaBase, categoria: string, mes: string): number {
  return totais[`${categoria}|${mes}`] ?? 0
}

/* lista "AAAA-MM" do mês de início ao de fim, como o eixo X do gráfico */
export function mesesDoPeriodo(inicio: string, fim: string): string[] {
  const meses: string[] = []
  let [ano, mes] = inicio.slice(0, 7).split('-').map(Number)
  const [anoFim, mesFim] = fim.slice(0, 7).split('-').map(Number)
  while (ano < anoFim || (ano === anoFim && mes <= mesFim)) {
    meses.push(`${ano}-${String(mes).padStart(2, '0')}`)
    mes += 1
    if (mes > 12) {
      mes = 1
      ano += 1
    }
  }
  return meses
}

/* pré-condição dos testes: a massa da análise precisa estar na base */
Cypress.Commands.add('conferirMassaDaAnalise', () => {
  cy.task<number>('contarClientesDaMassa').then((clientes) => {
    if (clientes === 0) {
      throw new Error('A massa da análise de vendas não está na base. Rode "npm run massa:analise" com o backend no ar.')
    }
  })
})

Cypress.Commands.add('comprasDaMassaForaDoGrafico', () => cy.task<CompraForaDoGrafico[]>('comprasDaMassaForaDoGrafico'))

Cypress.Commands.add('voltarCompraDaMassaParaAprovada', (email: string, data: string) =>
  cy.task<{ pedidoId: string; numero: string }>('voltarCompraDaMassaParaAprovada', { email, data })
)

Cypress.Commands.add('somarVendasEntreguesNaBase', (inicio: string, fim: string, categorias: string[]) =>
  cy.task<TotaisDaBase>('somarVendasEntregues', { inicio, fim, categorias })
)

/* soma das vendas em qualquer status (para mostrar o que o gráfico deixa de fora) */
Cypress.Commands.add('somarVendasDeTodosOsStatusNaBase', (inicio: string, fim: string, categorias: string[]) =>
  cy.task<TotaisDaBase>('somarVendasEntregues', {
    inicio,
    fim,
    categorias,
    status: ['EM_PROCESSAMENTO', 'APROVADA', 'REPROVADA', 'EM_TRANSPORTE', 'ENTREGUE', 'EM_TROCA', 'TROCA_AUTORIZADA', 'TROCADO', 'CANCELADA'],
  })
)

Cypress.Commands.add('loginComoGerente', () => {
  cy.login('gerente@astarte.com', 'Gerente@2026')
  cy.getBySel('header-admin-link').click()
})

Cypress.Commands.add('tokenViaApi', (email: string, senha: string) =>
  cy.request('POST', api('/api/auth/login'), { email, senha }).its('body.token')
)

/* troca de rota pelo próprio roteador da SPA (o token fica em memória: cy.visit deslogaria) */
Cypress.Commands.add('navegarNaSpa', (caminho: string) => {
  cy.window().then((janela) => {
    janela.history.pushState({}, '', caminho)
    janela.dispatchEvent(new PopStateEvent('popstate'))
  })
})

Cypress.Commands.add('abrirAnaliseDeVendas', () => {
  cy.loginComoAdmin()
  cy.getBySel('admin-nav-analise').click()
  cy.contains('h1', 'Análise de vendas').should('be.visible')
})

/* RF0055 a RF0057 - informa o período, marca as categorias e consulta pela tela */
Cypress.Commands.add('consultarAnalisePelaTela', (inicio: string, fim: string, categorias: string[]) => {
  cy.getBySel('analise-inicio').clear().type(inicio)
  cy.getBySel('analise-fim').clear().type(fim)
  cy.get('[data-cy^="analise-categoria-"]').each(($caixa) => {
    const categoria = $caixa.attr('data-cy')!.replace('analise-categoria-', '')
    if (categorias.includes(categoria) !== $caixa.is(':checked')) {
      cy.wrap($caixa).click()
    }
  })
  cy.getBySel('analise-consultar').click()
})

/* confere cada célula da tabela do gráfico com a soma das vendas ENTREGUE na base */
Cypress.Commands.add('conferirAnaliseComABase', (inicio: string, fim: string, categorias: string[]) => {
  cy.somarVendasEntreguesNaBase(inicio, fim, categorias).then((totais) => {
    categorias.forEach((categoria) =>
      mesesDoPeriodo(inicio, fim).forEach((mes) =>
        cy.getBySel(`analise-valor-${categoria}-${mes}`).should('have.text', brl(totalNaBase(totais, categoria, mes)))
      )
    )
  })
})

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      conferirMassaDaAnalise(): Chainable<void>
      comprasDaMassaForaDoGrafico(): Chainable<CompraForaDoGrafico[]>
      voltarCompraDaMassaParaAprovada(email: string, data: string): Chainable<{ pedidoId: string; numero: string }>
      somarVendasEntreguesNaBase(inicio: string, fim: string, categorias: string[]): Chainable<TotaisDaBase>
      somarVendasDeTodosOsStatusNaBase(inicio: string, fim: string, categorias: string[]): Chainable<TotaisDaBase>
      loginComoGerente(): Chainable<void>
      tokenViaApi(email: string, senha: string): Chainable<string>
      navegarNaSpa(caminho: string): Chainable<void>
      abrirAnaliseDeVendas(): Chainable<void>
      consultarAnalisePelaTela(inicio: string, fim: string, categorias: string[]): Chainable<void>
      conferirAnaliseComABase(inicio: string, fim: string, categorias: string[]): Chainable<void>
    }
  }
}
