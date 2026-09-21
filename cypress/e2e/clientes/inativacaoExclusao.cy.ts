/// <reference types="cypress" />

/* RF0023 - inativar cadastro de cliente (soft delete, preserva histórico).
   Exclusão real (fora do DRS original, exigida pelo enunciado da entrega para
   distinguir inativação de exclusão): só é permitida quando o cliente não tem
   pedidos vinculados. Esse segundo caso (cliente COM pedidos, exclusão bloqueada)
   ainda não tem teste automatizado aqui porque o módulo de Vendas do backend
   ainda não existe para gerar um pedido real via API. Assim que existir, entra
   um terceiro teste neste arquivo cobrindo esse caminho. */

describe('Cliente - Inativação e Exclusão', () => {
  it('RF0023 - inativa um cliente ativo e some o botão de inativar novamente', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoAdmin()
      cy.irParaDetalheDoCliente(cliente.id as string)

      cy.getBySel('cliente-status').should('contain.text', 'Ativo')
      cy.getBySel('cliente-inativar').click()

      cy.getBySel('cliente-status').should('contain.text', 'Inativo')
      cy.getBySel('cliente-inativar').should('not.exist')

      cy.excluirClienteViaApi(cliente.id as string)
    })
  })

  it('Exclusão - remove definitivamente um cliente sem pedidos vinculados', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoAdmin()
      cy.irParaDetalheDoCliente(cliente.id as string)

      cy.getBySel('cliente-excluir').click()
      cy.getBySel('cliente-confirmar-exclusao').click()

      cy.location('pathname').should('eq', '/admin/clientes')
    })
  })
})