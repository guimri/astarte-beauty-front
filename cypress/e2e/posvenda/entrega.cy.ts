/// <reference types="cypress" />

import type { ProdutoTeste } from '../../support/vendas'

/* Despacho e entrega das vendas pelo administrador.
   RF0039 / RN0039 - somente vendas APROVADAS são despachadas (EM TRANSPORTE)
   RF0040 / RN0040 - somente vendas EM TRANSPORTE têm a entrega confirmada (ENTREGUE) */

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`

/* tenta a transição direto na API, como um cliente HTTP qualquer faria */
function transicaoViaApi(pedidoId: string, acao: 'despacho' | 'entrega') {
  return cy.tokenAdminViaApi().then((token) =>
    cy.request({
      method: 'PATCH',
      url: api(`/api/admin/pedidos/${pedidoId}/${acao}`),
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    })
  )
}

describe('Pós-venda - Despacho e entrega', () => {
  let produto: ProdutoTeste

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 25, estoque: 10 }).then((criado) => (produto = criado))
  })

  it('RF0039/RF0040 - despacha a venda aprovada e confirma a entrega', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.finalizarCompraViaApi(cliente, { itens: [{ produto, quantidade: 1 }] }).then((pedido) => {
        cy.aguardarStatusPedido(cliente.id, pedido.id, 'APROVADA')

        cy.loginComoAdmin()
        cy.getBySel('admin-nav-vendas').click()

        // RF0039 - despacho
        cy.getBySel('vendas-filtro-status').select('APROVADA')
        cy.getBySel(`venda-${pedido.numero}`).within(() => {
          cy.getBySel('venda-status').should('have.text', 'APROVADA')
          cy.getBySel('venda-confirmar-entrega').should('not.exist')
          cy.getBySel('venda-despachar').click()
        })
        cy.getBySel('feedback-sucesso').should('have.text', `Pedido ${pedido.numero} despachado: status EM TRANSPORTE.`)

        // RF0040 - confirmação da entrega
        cy.getBySel('vendas-filtro-status').select('EM TRANSPORTE')
        cy.getBySel(`venda-${pedido.numero}`).within(() => {
          cy.getBySel('venda-status').should('have.text', 'EM TRANSPORTE')
          cy.getBySel('venda-despachar').should('not.exist')
          cy.getBySel('venda-confirmar-entrega').click()
        })
        cy.getBySel('feedback-sucesso').should('have.text', `Entrega do pedido ${pedido.numero} confirmada: status ENTREGUE.`)

        cy.getBySel('vendas-filtro-status').select('ENTREGUE')
        cy.getBySel(`venda-${pedido.numero}`).within(() => {
          cy.getBySel('venda-status').should('have.text', 'ENTREGUE')
          cy.getBySel('venda-detalhes').click()
          cy.getBySel('venda-historico')
            .should('contain.text', 'EM TRANSPORTE')
            .and('contain.text', 'ENTREGUE')
            .and('contain.text', 'admin@astarte.com')
        })

        // o cliente acompanha o novo status e já pode pedir troca
        cy.loginComoCliente(cliente.email)
        cy.getBySel('header-nav-pedidos').click()
        cy.getBySel(`pedido-${pedido.numero}`).within(() => {
          cy.getBySel('pedido-status').should('have.text', 'ENTREGUE')
          cy.getBySel('pedido-solicitar-troca').should('be.visible')
        })
        cy.getBySel('header-notificacoes').click()
        cy.getBySel('notificacoes-painel').should('contain.text', `Compra ${pedido.numero}: ENTREGUE`)
      })
    })
  })

  it('RN0039 - venda ainda não aprovada não pode ser despachada', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.finalizarCompraViaApi(cliente, { itens: [{ produto, quantidade: 1 }] }).then((pedido) => {
        cy.loginComoAdmin()
        cy.getBySel('admin-nav-vendas').click()
        cy.getBySel('vendas-filtro-status').select('EM PROCESSAMENTO')

        cy.getBySel(`venda-${pedido.numero}`).within(() => {
          cy.getBySel('venda-status').should('have.text', 'EM PROCESSAMENTO')
          cy.getBySel('venda-despachar').should('not.exist')
          cy.contains('Nenhuma ação disponível para este status.').should('be.visible')
        })

        // a regra também vale para quem chama a API diretamente
        transicaoViaApi(pedido.id, 'despacho').then((resposta) => {
          expect(resposta.status).to.eq(422)
          expect(resposta.body.erro).to.contain('Somente vendas com status APROVADA podem ser despachadas')
        })
      })
    })
  })

  it('RN0040 - venda que não está EM TRANSPORTE não tem a entrega confirmada', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.finalizarCompraViaApi(cliente, { itens: [{ produto, quantidade: 1 }] }).then((pedido) => {
        cy.aguardarStatusPedido(cliente.id, pedido.id, 'APROVADA')

        cy.loginComoAdmin()
        cy.getBySel('admin-nav-vendas').click()
        cy.getBySel('vendas-filtro-status').select('APROVADA')
        cy.getBySel(`venda-${pedido.numero}`).within(() => {
          cy.getBySel('venda-despachar').should('be.visible')
          cy.getBySel('venda-confirmar-entrega').should('not.exist')
        })

        transicaoViaApi(pedido.id, 'entrega').then((resposta) => {
          expect(resposta.status).to.eq(422)
          expect(resposta.body.erro).to.eq(
            `Somente vendas com status EM TRANSPORTE podem ter a entrega confirmada. O pedido ${pedido.numero} está APROVADA.`
          )
        })
      })
    })
  })
})
