/// <reference types="cypress" />

/* RF0022 - alterar cliente (dados cadastrais, exceto senha e CPF, que têm fluxo próprio). */

describe('Cliente - Alteração', () => {
  it('RF0022 - altera nome, e-mail e telefone do cliente', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoAdmin()
      cy.irParaDetalheDoCliente(cliente.id as string)

      cy.getBySel('cliente-nome').clear().type('Nome Alterado pelo Teste')
      cy.getBySel('cliente-email').clear().type(`alterado.${Date.now()}@teste.com`)
      cy.getBySel('cliente-ddd').clear().type('21')
      cy.getBySel('cliente-numero-telefone').clear().type('912345678')

      cy.getBySel('cliente-salvar').click()

      cy.getBySel('feedback-sucesso').should('be.visible')
      cy.getBySel('cliente-nome').should('have.value', 'Nome Alterado pelo Teste')

      cy.excluirClienteViaApi(cliente.id as string)
    })
  })

  it('RF0022 - não permite alterar para um e-mail já usado por outro cliente', () => {
    cy.criarClienteViaApi().then((clienteA) => {
      cy.criarClienteViaApi().then((clienteB) => {
        cy.loginComoAdmin()
        cy.irParaDetalheDoCliente(clienteB.id as string)

        cy.getBySel('cliente-email').clear().type(clienteA.email as string)
        cy.getBySel('cliente-salvar').click()

        cy.getBySel('feedback-erro').should('contain.text', 'e-mail')

        cy.excluirClienteViaApi(clienteA.id as string)
        cy.excluirClienteViaApi(clienteB.id as string)
      })
    })
  })
})