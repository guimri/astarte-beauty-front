/* Comandos de apoio aos testes da análise gráfica de vendas (RF0055 a RF0057,
   RNF0043, RNF0011). A massa de dados é criada pelas funcionalidades já
   implementadas (compra, aprovação pela operadora simulada, despacho e entrega)
   e depois distribuída em meses passados pela task datarPedido. A consulta sob
   teste é feita pela tela de análise. */

import { brl } from './vendas'
import type { ClienteTeste, CompraViaApi, PedidoTeste } from './posvenda'

export type VendaNaBase = { compra: CompraViaApi; data: string; entregar?: boolean }
export type TotaisDaBase = Record<string, number> // chave "categoria|AAAA-MM"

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

/* Finaliza todas as compras, espera a operadora aprovar, despacha e entrega as
   marcadas e muda a data de cada uma. As compras são aprovadas em paralelo pela
   operadora simulada, por isso todas são finalizadas antes da primeira espera. */
Cypress.Commands.add('registrarVendasViaApi', (cliente: ClienteTeste, vendas: VendaNaBase[]) => {
  const pedidos: PedidoTeste[] = []
  vendas.forEach(({ compra }) => cy.finalizarCompraViaApi(cliente, compra).then((pedido) => pedidos.push(pedido)))

  return cy.then(() => {
    vendas.forEach((venda, indice) => {
      const pedido = pedidos[indice]
      const statusEsperado = venda.compra.cartaoNumero ? 'REPROVADA' : 'APROVADA'
      cy.aguardarStatusPedido(cliente.id, pedido.id, statusEsperado)
      if (venda.entregar !== false && statusEsperado === 'APROVADA') {
        cy.despacharPedidoViaApi(pedido.id)
        cy.confirmarEntregaViaApi(pedido.id)
      }
      cy.task('datarPedido', { pedidoId: pedido.id, data: venda.data })
    })
    return cy.wrap(pedidos)
  })
})

Cypress.Commands.add('somarVendasEntreguesNaBase', (inicio: string, fim: string, categorias: string[]) =>
  cy.task<TotaisDaBase>('somarVendasEntregues', { inicio, fim, categorias })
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
      registrarVendasViaApi(cliente: ClienteTeste, vendas: VendaNaBase[]): Chainable<PedidoTeste[]>
      somarVendasEntreguesNaBase(inicio: string, fim: string, categorias: string[]): Chainable<TotaisDaBase>
      loginComoGerente(): Chainable<void>
      tokenViaApi(email: string, senha: string): Chainable<string>
      navegarNaSpa(caminho: string): Chainable<void>
      abrirAnaliseDeVendas(): Chainable<void>
      consultarAnalisePelaTela(inicio: string, fim: string, categorias: string[]): Chainable<void>
      conferirAnaliseComABase(inicio: string, fim: string, categorias: string[]): Chainable<void>
    }
  }
}
