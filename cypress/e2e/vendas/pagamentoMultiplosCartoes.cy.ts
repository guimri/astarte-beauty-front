/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'

/* Roteiro 4 - pagamento com mais de um cartão de crédito, respeitando o valor
   mínimo de cada cartão.
   RN0034 - mais de um cartão, com mínimo de R$ 10,00 por cartão

   Compra: 1 × R$ 80,00 + frete R$ 13,65 (SP, peso mínimo 0,3 kg) = R$ 93,65. */

describe('Vendas - Pagamento com mais de um cartão', () => {
  let creme: ProdutoTeste // R$ 80,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 50, estoque: 10 }).then((produto) => (creme = produto))
  })

  function prepararCompra() {
    return cy.criarClienteViaApi().then((cliente) => {
      const endereco = (cliente.enderecos as { id: string }[])[0]
      cy.criarCartaoViaApi(cliente.id, { numero: '4111111111111111', preferencial: true })
      cy.criarCartaoViaApi(cliente.id, { numero: '5555555555554444', bandeira: 'Mastercard' })

      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(creme, 1)
      cy.irParaCheckout()
      cy.selecionarEnderecoNoCheckout(endereco.id)
      cy.getBySel('checkout-total').should('have.text', brl(93.65))
    })
  }

  it('RN0034 - divide o pagamento entre dois cartões com pelo menos R$ 10,00 em cada', () => {
    prepararCompra()

    cy.pagarComCartaoNoCheckout('1111', 50)
    cy.pagarComCartaoNoCheckout('4444', 43.65)
    cy.getBySel('checkout-concluir').click()

    cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')
    cy.getBySel('pedido-pagamentos')
      .should('contain.text', `•••• 1111 — ${brl(50)}`)
      .and('contain.text', `•••• 4444 — ${brl(43.65)}`)
  })

  it('RN0034 - recusa cartão com menos de R$ 10,00 quando não há cupom', () => {
    prepararCompra()

    cy.pagarComCartaoNoCheckout('1111', 88.65)
    cy.pagarComCartaoNoCheckout('4444', 5)
    cy.getBySel('checkout-concluir').click()

    cy.getBySel('feedback-erro').should('contain.text', 'Cada cartão precisa receber ao menos R$ 10,00')
    cy.getBySel('pedido-status').should('not.exist')
  })
})
