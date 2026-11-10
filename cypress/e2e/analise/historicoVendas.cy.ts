/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'
import { CARTAO_RECUSADO, type ClienteTeste } from '../../support/posvenda'
import { totalNaBase } from '../../support/analise'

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

   Massa de dados: vendas criadas pelo fluxo real (compra, aprovação, despacho e
   entrega) e distribuídas em março, abril e maio de 2025. Como a base guarda as
   execuções anteriores, o valor esperado de cada mês é a soma das vendas
   ENTREGUE registradas na base (cenário 1 do roteiro); os cenários 5 e 6
   conferem a variação exata causada pela compra do próprio teste. */

const INICIO = '2025-03-01'
const FIM = '2025-05-31'
const TODAS = ['Maquiagem', 'Perfumes', 'Haircare']
const URL_ANALISE = () => `${Cypress.expose('apiUrl')}/api/admin/analise/vendas`

function cenario(titulo: string) {
  cy.log(`**${titulo}**`)
}

describe('Análise - Histórico de vendas por categoria', () => {
  it('Roteiro completo da análise gráfica de vendas (cenários 1 a 8 e validações do período)', () => {
    let cliente: ClienteTeste
    let batom: ProdutoTeste // Maquiagem, R$ 40,00
    let perfume: ProdutoTeste // Perfumes, R$ 80,00
    let mascara: ProdutoTeste // Haircare, R$ 48,00

    /* ---------- massa de dados ---------- */
    cenario('Massa de dados: vendas de várias categorias em março, abril e maio de 2025')
    cy.criarProdutoViaApi({ custo: 25, estoque: 50, categorias: ['Maquiagem'], nome: `Batom Teste ${Date.now()}` }).then((p) => (batom = p))
    cy.criarProdutoViaApi({ custo: 50, estoque: 50, categorias: ['Perfumes'], nome: `Perfume Teste ${Date.now()}` }).then((p) => (perfume = p))
    cy.criarProdutoViaApi({ custo: 30, estoque: 50, categorias: ['Haircare'], nome: `Máscara Teste ${Date.now()}` }).then((p) => (mascara = p))
    cy.criarClienteViaApi().then((c) => {
      cliente = c
      cy.registrarVendasViaApi(cliente, [
        { compra: { itens: [{ produto: batom, quantidade: 2 }] }, data: '2025-03-10 10:00:00' },
        { compra: { itens: [{ produto: batom, quantidade: 1 }, { produto: perfume, quantidade: 1 }] }, data: '2025-04-15 10:00:00' },
        { compra: { itens: [{ produto: mascara, quantidade: 1 }] }, data: '2025-04-05 10:00:00' },
        { compra: { itens: [{ produto: perfume, quantidade: 2 }] }, data: '2025-05-20 10:00:00' },
      ])
    })

    cy.abrirAnaliseDeVendas()

    /* ---------- cenário 1 ---------- */
    cy.then(() => cenario('Cenário 1 - RF0055: uma categoria; valores mensais = soma das vendas ENTREGUE da base'))
    cy.consultarAnalisePelaTela(INICIO, FIM, ['Maquiagem'])
    cy.getBySel('analise-periodo').should('have.text', 'Período: 03/2025 a 05/2025')
    cy.get('[data-cy^="analise-linha-"]').should('have.length', 1)
    cy.conferirAnaliseComABase(INICIO, FIM, ['Maquiagem'])
    // as vendas do próprio teste estão contidas nos totais (2 × R$ 40,00 em março)
    cy.somarVendasEntreguesNaBase(INICIO, FIM, ['Maquiagem']).then((totais) => {
      expect(totalNaBase(totais, 'Maquiagem', '2025-03')).to.be.at.least(80)
      expect(totalNaBase(totais, 'Maquiagem', '2025-04')).to.be.at.least(40)
    })

    /* ---------- cenário 2 ---------- */
    cy.then(() => cenario('Cenário 2 - RF0057: comparação entre duas ou mais categorias'))
    cy.consultarAnalisePelaTela(INICIO, FIM, TODAS)
    cy.get('[data-cy^="analise-linha-"]').should('have.length', 3)
    TODAS.forEach((categoria) => cy.getBySel(`analise-linha-${categoria}`).should('be.visible'))
    cy.conferirAnaliseComABase(INICIO, FIM, TODAS)

    /* ---------- cenário 3 ---------- */
    cy.then(() => cenario('Cenário 3 - RNF0043: gráfico de linhas, valores em reais agrupados por mês'))
    cy.getBySel('analise-grafico').within(() => {
      // uma linha por categoria, cada uma com um ponto por mês
      cy.get('.recharts-line').should('have.length', 3)
      cy.get('.recharts-line-dots').first().find('circle').should('have.length', 3)
      // eixo X: mês/ano
      cy.get('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value').then(($ticks) => {
        expect([...$ticks].map((t) => t.textContent)).to.deep.equal(['03/2025', '04/2025', '05/2025'])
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
        expect(new Set([...$linhas].map((linha) => linha.getAttribute('stroke'))).size).to.eq(3)
      })
    })

    /* ---------- cenário 4 ---------- */
    cy.then(() => cenario('Cenário 4 - RF0056: alterar a data de início ou de fim gera um novo resultado'))
    cy.consultarAnalisePelaTela('2025-04-01', FIM, ['Maquiagem'])
    cy.getBySel('analise-periodo').should('have.text', 'Período: 04/2025 a 05/2025')
    cy.getBySel('analise-valor-Maquiagem-2025-03').should('not.exist')
    cy.get('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value').should('have.length', 2)
    cy.conferirAnaliseComABase('2025-04-01', FIM, ['Maquiagem'])

    cy.consultarAnalisePelaTela('2025-04-01', '2025-04-30', ['Maquiagem'])
    cy.getBySel('analise-periodo').should('have.text', 'Período: 04/2025 a 04/2025')
    cy.getBySel('analise-valor-Maquiagem-2025-05').should('not.exist')
    cy.conferirAnaliseComABase('2025-04-01', '2025-04-30', ['Maquiagem'])

    /* ---------- cenário 5 ---------- */
    cy.then(() => cenario('Cenário 5 - compras com status diferente de ENTREGUE não são contabilizadas'))
    cy.consultarAnalisePelaTela(INICIO, FIM, ['Maquiagem'])
    cy.getBySel('analise-valor-Maquiagem-2025-04').invoke('text').then((antes) => {
      // compra APROVADA (não entregue) e compra REPROVADA no mesmo mês
      cy.registrarVendasViaApi(cliente, [
        { compra: { itens: [{ produto: batom, quantidade: 3 }] }, data: '2025-04-20 10:00:00', entregar: false },
        { compra: { itens: [{ produto: batom, quantidade: 1 }], cartaoNumero: CARTAO_RECUSADO }, data: '2025-04-21 10:00:00' },
      ]).then((pedidos) => {
        cy.consultarPedidoViaApi(cliente.id, pedidos[0].id).its('status').should('eq', 'APROVADA')
        cy.consultarPedidoViaApi(cliente.id, pedidos[1].id).its('status').should('eq', 'REPROVADA')
      })

      cy.getBySel('analise-consultar').click()
      cy.getBySel('analise-valor-Maquiagem-2025-04').should('have.text', antes)
      cy.conferirAnaliseComABase(INICIO, FIM, ['Maquiagem'])
    })

    /* ---------- cenário 6 ---------- */
    cy.then(() => cenario('Cenário 6 - compra que passa a ENTREGUE aparece na consulta seguinte'))
    cy.then(() =>
      cy.registrarVendasViaApi(cliente, [
        { compra: { itens: [{ produto: batom, quantidade: 2 }] }, data: '2025-05-12 10:00:00', entregar: false },
      ])
    ).then(([pedido]) => {
      cy.getBySel('analise-consultar').click()
      cy.somarVendasEntreguesNaBase(INICIO, FIM, ['Maquiagem']).then((totais) => {
        const antes = totalNaBase(totais, 'Maquiagem', '2025-05')
        cy.getBySel('analise-valor-Maquiagem-2025-05').should('have.text', brl(antes))

        // a compra é despachada e entregue (RF0039 / RF0040)
        cy.despacharPedidoViaApi(pedido.id)
        cy.confirmarEntregaViaApi(pedido.id).its('status').should('eq', 'ENTREGUE')

        // a consulta seguinte soma os 2 × R$ 40,00 no mês da compra
        cy.getBySel('analise-consultar').click()
        cy.getBySel('analise-valor-Maquiagem-2025-05').should('have.text', brl(antes + 80))
      })
    })

    /* ---------- validações do período e das categorias (DRS) ---------- */
    cy.then(() => cenario('RF0056 / RN0072 / RF0057 - validações do período e da seleção de categorias'))
    cy.consultarAnalisePelaTela('2025-05-01', '2025-03-01', ['Maquiagem'])
    cy.getBySel('feedback-erro').should('have.text', 'A data de fim não pode ser anterior à data de início.')
    cy.getBySel('analise-resultado').should('not.exist')

    cy.consultarAnalisePelaTela('2023-01-01', '2025-01-31', ['Maquiagem'])
    cy.getBySel('feedback-erro').should('have.text', 'O período de análise deve ter no máximo 24 meses.')

    cy.consultarAnalisePelaTela(INICIO, FIM, [])
    cy.getBySel('feedback-erro').should('have.text', 'Selecione ao menos uma categoria de produtos para a análise.')

    /* ---------- cenário 8 ---------- */
    cy.then(() => cenario('Cenário 8 - RNF0011: a consulta responde em até 1 segundo'))
    cy.tokenAdminViaApi().then((token) => {
      ;[
        `inicio=${INICIO}&fim=${FIM}&categorias=Maquiagem`,
        `inicio=${INICIO}&fim=${FIM}&categorias=Maquiagem&categorias=Perfumes&categorias=Haircare`,
        'inicio=2024-12-01&fim=2026-11-30&categorias=Maquiagem&categorias=Perfumes&categorias=Haircare&categorias=Skincare',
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

    // cliente: sem acesso à administração
    cy.then(() => cy.loginComoCliente(cliente.email))
    cy.getBySel('header-admin-link').should('not.exist')
    cy.navegarNaSpa('/admin/analise')
    cy.contains('Seu perfil não tem permissão para acessar a administração da loja.').should('be.visible')

    // a API recusa os outros perfis e quem não está autenticado
    cy.tokenViaApi('gerente@astarte.com', 'Gerente@2026').then((token) => {
      cy.request({ url: url(), headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).its('status').should('eq', 403)
    })
    cy.then(() => cy.tokenClienteViaApi(cliente.email)).then((token) => {
      cy.request({ url: url(), headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).its('status').should('eq', 403)
    })
    cy.request({ url: url(), failOnStatusCode: false }).its('status').should('be.oneOf', [401, 403])
  })
})
