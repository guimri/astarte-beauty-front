/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'

/* Roteiro 2 e 7 - compra com endereço e cartão previamente cadastrados,
   finalizada com status EM PROCESSAMENTO.
   RF0033 - realizar compra a partir do carrinho
   RF0034 - frete calculado pelos itens e pelo endereço
   RF0035 - selecionar endereço de entrega já cadastrado
   RF0036 - selecionar cartão já cadastrado
   RF0038 - pedido finalizado com status EM PROCESSAMENTO

   Frete (critério adotado): CEP 08710-000 = região 0 (SP), R$ 12,90 + R$ 2,50/kg.
   2 unidades de 200 g = 0,4 kg -> R$ 13,90. */

describe('Vendas - Compra com endereço e cartão cadastrados', () => {
  let serum: ProdutoTeste // R$ 40,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 25, estoque: 10 }).then((produto) => (serum = produto))
  })

  it('RF0033/RF0038 - finaliza a compra e registra o pedido EM PROCESSAMENTO', () => {
    cy.criarClienteViaApi().then((cliente) => {
      const endereco = (cliente.enderecos as { id: string }[])[0]
      cy.criarCartaoViaApi(cliente.id, { numero: '4111111111111111', preferencial: true })

      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(serum, 2)
      cy.irParaCheckout()

      cy.selecionarEnderecoNoCheckout(endereco.id)
      cy.getBySel('checkout-frete-valor').should('have.text', brl(13.9))
      cy.getBySel('checkout-total').should('have.text', brl(80 + 13.9))

      cy.pagarComCartaoNoCheckout('1111')
      cy.getBySel('checkout-concluir').click()

      cy.getBySel('pedido-numero').should('contain.text', 'PED-')
      cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')
      cy.getBySel('pedido-total').should('have.text', brl(93.9))
      cy.getBySel('pedido-pagamentos').should('contain.text', '•••• 1111').and('contain.text', brl(93.9))

      // o pedido aparece no histórico do cliente com o mesmo status
      cy.getBySel('pedido-numero').invoke('text').then((numero) => {
        cy.getBySel('pedido-ver-pedidos').click()
        cy.getBySel(`pedido-${numero}`).find('[data-cy="pedido-status"]').should('have.text', 'EM PROCESSAMENTO')
      })

      // e o carrinho foi esvaziado
      cy.getBySel('header-carrinho').click()
      cy.getBySel('carrinho-vazio').should('be.visible')
    })
  })
})
