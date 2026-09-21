/// <reference types="cypress" />

/* RF0024 - consulta de clientes por filtro definido pelo usuário, combinado ou isolado. */

describe('Cliente - Consulta', () => {
  it('RF0024 - filtra clientes por nome', () => {
    const sufixo = `${Date.now()}`
    cy.criarClienteViaApi({ nome: `Zeladora Busca ${sufixo}` }).then((cliente) => {
      cy.loginComoAdmin()
      cy.irParaListaDeClientes()

      cy.getBySel('admin-clientes-busca-nome').type(`Zeladora Busca ${sufixo}`)

      cy.getBySel('admin-clientes-linha').should('have.length', 1)
      cy.getBySel('admin-clientes-linha').should('contain.text', cliente.email)

      cy.excluirClienteViaApi(cliente.id as string)
    })
  })

  it('RF0024 - filtro "somente ativos" isolado esconde clientes inativados', () => {
    const sufixo = `${Date.now()}`
    cy.criarClienteViaApi({ nome: `Cliente Ativo ${sufixo}` }).then((cliente) => {
      cy.request('PATCH', `${Cypress.expose('apiUrl')}/api/clientes/${cliente.id}/inativar`).then(() => {
        cy.loginComoAdmin()
        cy.irParaListaDeClientes()

        cy.getBySel('admin-clientes-busca-nome').type(`Cliente Ativo ${sufixo}`)
        cy.getBySel('admin-clientes-contagem').should('contain.text', '1 cliente')

        cy.getBySel('admin-clientes-somente-ativos').check()
        cy.getBySel('admin-clientes-contagem').should('contain.text', '0 cliente')

        cy.excluirClienteViaApi(cliente.id as string)
      })
    })
  })
})