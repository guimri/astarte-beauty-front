/// <reference types="cypress" />

import { brl } from '../../support/vendas'
import { mesesDoPeriodo, totalNaBase, type CompraForaDoGrafico } from '../../support/analise'

/* Análise gráfica do histórico de vendas por categoria.
   RF0055 - consultar o histórico de vendas por categoria em um período
   RF0056 - data de início e de fim; a de fim não pode ser anterior à de início
   RF0057 - selecionar uma ou mais categorias para comparação
   RN0071 / RN0073 - agrupamento por mês; mês sem venda vale R$ 0,00
   RN0072 - período de 1 a 24 meses
   RNF0043 - gráfico de linhas: meses (mês/ano) no eixo X e R$ no eixo Y
   RNF0011 - consulta respondida em até 1 segundo
   Critérios da atividade: comparação entre categorias, acesso só do administrador,
   somente compras ENTREGUE e valor total em reais. A compra entra no mês em que foi feita.

   Pedido do professor: o roteiro inteiro roda em um único caso de teste (um play).
   Cada cenário do roteiro é um bloco marcado com cy.log no painel do Cypress.

   Massa de dados: vendas de nov/2025 a nov/2026 em cinco categorias, criadas pelo
   fluxo real da loja com "npm run massa:analise" (scripts/massaAnaliseVendas.mjs).
   O teste não cria vendas: ele confere o gráfico com a soma das vendas ENTREGUE
   registradas na base. A massa também tem compras REPROVADA, APROVADA e
   EM TRANSPORTE (cenário 5); a compra APROVADA de out/2026 é despachada e
   entregue no cenário 6 e volta a APROVADA no início e no fim do teste. */

const INICIO = '2025-11-01'
const FIM = '2026-11-30'
const MESES = mesesDoPeriodo(INICIO, FIM).map((mes) => `${mes.slice(5)}/${mes.slice(0, 4)}`) // 11/2025 ... 11/2026
const TODAS = ['Skincare', 'Maquiagem', 'Perfumes', 'Haircare', 'Corpo e Banho']

/* clientes e compras da massa (ver scripts/massaAnaliseVendas.mjs) */
const CLIENTE_DA_MASSA = 'helena.martins@massa.astarte.com'
const COMPRA_APROVADA_DA_MASSA = { email: 'beatriz.souza@massa.astarte.com', data: '2026-10-28 16:30:00' }

const URL_ANALISE = () => `${Cypress.expose('apiUrl')}/api/admin/analise/vendas`

function cenario(titulo: string) {
  cy.log(`**${titulo}**`)
}

describe('Análise - Histórico de vendas por categoria', () => {
  it('Roteiro completo da análise gráfica de vendas (cenários 1 a 8 e validações do período)', () => {
    let foraDoGrafico: CompraForaDoGrafico[] = []
    let compraAprovada: { pedidoId: string; numero: string }

    /* ---------- massa de dados ---------- */
    cenario('Massa de dados: vendas de nov/2025 a nov/2026 (npm run massa:analise)')
    cy.conferirMassaDaAnalise()
    cy.voltarCompraDaMassaParaAprovada(COMPRA_APROVADA_DA_MASSA.email, COMPRA_APROVADA_DA_MASSA.data).then((c) => (compraAprovada = c))
    cy.comprasDaMassaForaDoGrafico().then((compras) => (foraDoGrafico = compras))

    cy.abrirAnaliseDeVendas()

    /* ---------- cenário 1 ---------- */
    cy.then(() => cenario('Cenário 1 - RF0055: uma categoria; valores mensais = soma das vendas ENTREGUE da base'))
    cy.consultarAnalisePelaTela(INICIO, FIM, ['Maquiagem'])
    cy.getBySel('analise-periodo').should('have.text', 'Período: 11/2025 a 11/2026')
    cy.get('[data-cy^="analise-linha-"]').should('have.length', 1)
    cy.conferirAnaliseComABase(INICIO, FIM, ['Maquiagem'])
    // as vendas da massa estão contidas nos totais (ex.: Natal e carnaval)
    cy.somarVendasEntreguesNaBase(INICIO, FIM, ['Maquiagem']).then((totais) => {
      expect(totalNaBase(totais, 'Maquiagem', '2025-12')).to.be.at.least(344)
      expect(totalNaBase(totais, 'Maquiagem', '2026-02')).to.be.at.least(384)
    })

    /* ---------- cenário 2 ---------- */
    cy.then(() => cenario('Cenário 2 - RF0057: comparação entre duas ou mais categorias'))
    cy.consultarAnalisePelaTela(INICIO, FIM, TODAS)
    cy.get('[data-cy^="analise-linha-"]').should('have.length', TODAS.length)
    TODAS.forEach((categoria) => cy.getBySel(`analise-linha-${categoria}`).should('be.visible'))
    cy.conferirAnaliseComABase(INICIO, FIM, TODAS)
    // RN0073 - mês sem venda da categoria aparece com R$ 0,00
    cy.getBySel('analise-valor-Corpo e Banho-2026-02').should('have.text', brl(0))

    /* ---------- cenário 3 ---------- */
    cy.then(() => cenario('Cenário 3 - RNF0043: gráfico de linhas, valores em reais agrupados por mês'))
    cy.getBySel('analise-grafico').within(() => {
      // uma linha por categoria, cada uma com um ponto por mês
      cy.get('.recharts-line').should('have.length', TODAS.length)
      cy.get('.recharts-line-dots').each(($pontos) => expect($pontos.find('circle')).to.have.length(MESES.length))
      // eixo X: mês/ano, em ordem
      cy.get('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value').then(($ticks) => {
        expect([...$ticks].map((t) => t.textContent)).to.deep.equal(MESES)
      })
      // eixo Y: valores em reais (RNF0044)
      cy.get('.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value').each(($tick) => {
        expect($tick.text()).to.match(/^R\$\s/)
      })
      // legenda com o nome de cada categoria (RNF0045)
      cy.get('.recharts-legend-item-text').then(($itens) => {
        expect([...$itens].map((i) => i.textContent).sort()).to.deep.equal([...TODAS].sort())
      })
      // cores distintas por categoria
      cy.get('.recharts-line-curve').then(($linhas) => {
        expect(new Set([...$linhas].map((linha) => linha.getAttribute('stroke'))).size).to.eq(TODAS.length)
      })
    })

    /* ---------- cenário 4 ---------- */
    cy.then(() => cenario('Cenário 4 - RF0056: alterar a data de início ou de fim gera um novo resultado'))
    cy.consultarAnalisePelaTela('2026-05-01', FIM, ['Maquiagem', 'Perfumes'])
    cy.getBySel('analise-periodo').should('have.text', 'Período: 05/2026 a 11/2026')
    cy.getBySel('analise-valor-Maquiagem-2026-04').should('not.exist')
    cy.get('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value').should('have.length', 7)
    cy.conferirAnaliseComABase('2026-05-01', FIM, ['Maquiagem', 'Perfumes'])

    cy.consultarAnalisePelaTela('2026-05-01', '2026-08-31', ['Maquiagem', 'Perfumes'])
    cy.getBySel('analise-periodo').should('have.text', 'Período: 05/2026 a 08/2026')
    cy.getBySel('analise-valor-Maquiagem-2026-09').should('not.exist')
    cy.get('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value').should('have.length', 4)
    cy.conferirAnaliseComABase('2026-05-01', '2026-08-31', ['Maquiagem', 'Perfumes'])

    /* ---------- cenário 5 ---------- */
    cy.then(() => cenario('Cenário 5 - compras com status diferente de ENTREGUE não são contabilizadas'))
    cy.then(() => {
      // a massa tem uma compra de cada um destes status no período
      expect([...new Set(foraDoGrafico.map((c) => c.status))].sort()).to.deep.equal(['APROVADA', 'EM_TRANSPORTE', 'REPROVADA'])
    })
    cy.consultarAnalisePelaTela(INICIO, FIM, TODAS)
    cy.somarVendasEntreguesNaBase(INICIO, FIM, TODAS).then((entregues) =>
      cy.somarVendasDeTodosOsStatusNaBase(INICIO, FIM, TODAS).then((todas) =>
        foraDoGrafico.forEach((compra) => {
          cy.log(`${compra.numero} ${compra.status}: ${compra.categoria} ${compra.mes} ${brl(compra.valor)} fica fora`)
          // o gráfico mostra só as ENTREGUE do mês, sem o valor desta compra
          expect(totalNaBase(todas, compra.categoria, compra.mes)).to.be.at.least(totalNaBase(entregues, compra.categoria, compra.mes) + compra.valor)
          cy.getBySel(`analise-valor-${compra.categoria}-${compra.mes}`).should(
            'have.text',
            brl(totalNaBase(entregues, compra.categoria, compra.mes))
          )
        })
      )
    )

    /* ---------- cenário 6 ---------- */
    cy.then(() => cenario('Cenário 6 - compra que passa a ENTREGUE aparece na consulta seguinte'))
    cy.then(() => {
      const compra = foraDoGrafico.find((c) => c.pedidoId === compraAprovada.pedidoId)!
      const celula = `analise-valor-${compra.categoria}-${compra.mes}`
      cy.log(`${compra.numero} (APROVADA): ${compra.categoria} ${compra.mes} ${brl(compra.valor)}`)

      cy.somarVendasEntreguesNaBase(INICIO, FIM, [compra.categoria]).then((totais) => {
        const antes = totalNaBase(totais, compra.categoria, compra.mes)
        cy.getBySel(celula).should('have.text', brl(antes))

        // a compra é despachada e entregue pelo administrador (RF0039 / RF0040)
        cy.despacharPedidoViaApi(compra.pedidoId)
        cy.confirmarEntregaViaApi(compra.pedidoId).its('status').should('eq', 'ENTREGUE')

        // a consulta seguinte soma o valor da compra no mês em que ela foi feita
        cy.getBySel('analise-consultar').click()
        cy.getBySel(celula).should('have.text', brl(antes + compra.valor))
        cy.conferirAnaliseComABase(INICIO, FIM, TODAS)
      })
    })
    // a massa volta ao estado original para as próximas execuções
    cy.voltarCompraDaMassaParaAprovada(COMPRA_APROVADA_DA_MASSA.email, COMPRA_APROVADA_DA_MASSA.data)

    /* ---------- validações do período e das categorias (DRS) ---------- */
    cy.then(() => cenario('RF0056 / RN0072 / RF0057 - validações do período e da seleção de categorias'))
    cy.consultarAnalisePelaTela('2026-05-01', '2026-03-01', ['Maquiagem'])
    cy.getBySel('feedback-erro').should('have.text', 'A data de fim não pode ser anterior à data de início.')
    cy.getBySel('analise-resultado').should('not.exist')

    cy.consultarAnalisePelaTela('2024-10-01', '2026-11-30', ['Maquiagem'])
    cy.getBySel('feedback-erro').should('have.text', 'O período de análise deve ter no máximo 24 meses.')

    cy.consultarAnalisePelaTela(INICIO, FIM, [])
    cy.getBySel('feedback-erro').should('have.text', 'Selecione ao menos uma categoria de produtos para a análise.')

    /* ---------- cenário 8 ---------- */
    cy.then(() => cenario('Cenário 8 - RNF0011: a consulta responde em até 1 segundo'))
    const todasNaUrl = TODAS.map((c) => `categorias=${encodeURIComponent(c)}`).join('&')
    cy.tokenAdminViaApi().then((token) => {
      ;[
        `inicio=${INICIO}&fim=${FIM}&categorias=Maquiagem`,
        `inicio=${INICIO}&fim=${FIM}&${todasNaUrl}`,
        `inicio=2024-12-01&fim=2026-11-30&${todasNaUrl}`, // 24 meses, o máximo do RN0072
      ].forEach((consulta) => {
        cy.request({ url: `${URL_ANALISE()}?${consulta}`, headers: { Authorization: `Bearer ${token}` } }).then((resposta) => {
          expect(resposta.status).to.eq(200)
          expect(resposta.duration).to.be.lessThan(1000)
        })
      })
    })

    /* ---------- cenário 7 ---------- */
    cy.then(() => cenario('Cenário 7 - acesso permitido ao administrador e negado aos outros perfis'))
    const url = () => `${URL_ANALISE()}?inicio=${INICIO}&fim=${FIM}&categorias=Maquiagem`

    // administrador: a tela foi usada acima; a API também responde
    cy.tokenAdminViaApi().then((token) => {
      cy.request({ url: url(), headers: { Authorization: `Bearer ${token}` } }).its('status').should('eq', 200)
    })

    // gerente: entra na administração, mas sem a análise
    cy.loginComoGerente()
    cy.location('pathname').should('eq', '/admin/vendas')
    cy.getBySel('admin-nav-analise').should('not.exist')
    cy.navegarNaSpa('/admin/analise')
    cy.getBySel('analise-acesso-negado').should('contain.text', 'exclusiva do perfil administrador')

    // cliente (da massa): sem acesso à administração
    cy.loginComoCliente(CLIENTE_DA_MASSA)
    cy.getBySel('header-admin-link').should('not.exist')
    cy.navegarNaSpa('/admin/analise')
    cy.contains('Seu perfil não tem permissão para acessar a administração da loja.').should('be.visible')

    // a API recusa os outros perfis e quem não está autenticado
    cy.tokenViaApi('gerente@astarte.com', 'Gerente@2026').then((token) => {
      cy.request({ url: url(), headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).its('status').should('eq', 403)
    })
    cy.tokenClienteViaApi(CLIENTE_DA_MASSA).then((token) => {
      cy.request({ url: url(), headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).its('status').should('eq', 403)
    })
    cy.request({ url: url(), failOnStatusCode: false }).its('status').should('be.oneOf', [401, 403])
  })
})
