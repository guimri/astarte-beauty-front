/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'

/* Roteiro 1 - inclusão de mais de um produto no carrinho e alteração da quantidade.
   RF0031 - adicionar, alterar, excluir e visualizar itens do carrinho
   RF0032 - definir a quantidade na adição e na visualização do carrinho
   RN0031 - não permitir item indisponível nem quantidade acima do estoque */

describe('Vendas - Carrinho de compra', () => {
  let serum: ProdutoTeste // R$ 40,00 - 5 em estoque
  let creme: ProdutoTeste // R$ 80,00 - 2 em estoque
  let email: string

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 25, estoque: 5 }).then((produto) => (serum = produto))
    cy.criarProdutoViaApi({ custo: 50, estoque: 2 }).then((produto) => (creme = produto))
    cy.criarClienteViaApi().then((cliente) => (email = cliente.email))
  })

  it('RF0031/RF0032 - inclui dois produtos com quantidade escolhida na adição e altera a quantidade no carrinho', () => {
    cy.loginComoCliente(email)

    cy.adicionarAoCarrinhoPelaTela(serum, 3)
    cy.adicionarAoCarrinhoPelaTela(creme, 1)

    cy.getBySel('header-carrinho').click()
    cy.getBySel(`carrinho-item-${serum.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '3')
    cy.getBySel(`carrinho-item-${creme.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '1')
    cy.getBySel('carrinho-subtotal').should('have.text', brl(3 * 40 + 80))

    // RF0032 - alteração da quantidade na visualização do carrinho
    cy.getBySel(`carrinho-item-${serum.id}`).find('[data-cy="carrinho-diminuir"]').click()
    cy.getBySel(`carrinho-item-${serum.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '2')
    cy.getBySel(`carrinho-item-${creme.id}`).find('[data-cy="carrinho-aumentar"]').click()
    cy.getBySel(`carrinho-item-${creme.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '2')
    cy.getBySel('carrinho-subtotal').should('have.text', brl(2 * 40 + 2 * 80))

    // RF0031 - exclusão de item
    cy.getBySel(`carrinho-item-${serum.id}`).find('[data-cy="carrinho-remover"]').click()
    cy.getBySel(`carrinho-item-${serum.id}`).should('not.exist')
    cy.getBySel('carrinho-subtotal').should('have.text', brl(2 * 80))
  })

  it('RN0031 - não permite quantidade acima do disponível em estoque', () => {
    cy.loginComoCliente(email)
    cy.adicionarAoCarrinhoPelaTela(creme, 2)

    cy.getBySel('header-carrinho').click()
    cy.getBySel(`carrinho-item-${creme.id}`).find('[data-cy="carrinho-aumentar"]').click()

    cy.getBySel('feedback-erro').should('contain.text', 'Apenas 2 unidade(s) disponível(is) em estoque')
    cy.getBySel(`carrinho-item-${creme.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '2')
  })

  it('RN0031 - não permite adicionar produto sem estoque', () => {
    cy.criarProdutoViaApi({ custo: 30, estoque: 0 }).then((semEstoque) => {
      cy.loginComoCliente(email)
      cy.getBySel('catalogo-busca').type(semEstoque.nome)
      cy.getBySel(`produto-card-${semEstoque.id}`).click()

      cy.getBySel('produto-indisponivel').should('contain.text', 'esgotado')
      cy.getBySel('produto-adicionar').should('be.disabled')
    })
  })
})
