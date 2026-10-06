/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'

/* Roteiro 5 - pagamento com cartão de crédito e cupons, incluindo o valor
   inferior a R$ 10,00 no cartão previsto na RN0035.
   RF0037 - pagamento com cupons de troca, promocionais e cartão
   RN0033 - apenas um cupom promocional por compra
   RN0035 - cupons sempre pelo valor máximo; só então o cartão pode ficar abaixo de R$ 10,00

   Compra: 1 × R$ 80,00 + frete R$ 13,65 = R$ 93,65. */

describe('Vendas - Pagamento com cupons e cartão', () => {
  let creme: ProdutoTeste // R$ 80,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 50, estoque: 10 }).then((produto) => (creme = produto))
  })

  function prepararCompra(cupons: { tipo: 'TROCA' | 'PROMOCIONAL'; valor: number }[], doisCartoes = false) {
    return cy.criarClienteViaApi().then((cliente) => {
      const endereco = (cliente.enderecos as { id: string }[])[0]
      cy.criarCartaoViaApi(cliente.id, { numero: '4111111111111111', preferencial: true })
      if (doisCartoes) {
        cy.criarCartaoViaApi(cliente.id, { numero: '5555555555554444', bandeira: 'Mastercard' })
      }
      const codigos: string[] = []
      cupons.forEach((cupom) =>
        cy.carregarCupomNaBase(cliente.id, cupom.tipo, cupom.valor).then((criado) => codigos.push(criado.codigo))
      )

      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(creme, 1)
      cy.irParaCheckout()
      cy.selecionarEnderecoNoCheckout(endereco.id)
      cy.getBySel('checkout-total').should('have.text', brl(93.65))

      return cy.wrap(codigos)
    })
  }

  it('RN0035 - cupom de troca + R$ 8,65 no cartão (abaixo do mínimo, permitido com cupom)', () => {
    prepararCompra([{ tipo: 'TROCA', valor: 85 }]).then(([cupomTroca]) => {
      cy.selecionarCupomNoCheckout(cupomTroca)
      cy.getBySel('checkout-restante').should('have.text', brl(8.65))

      cy.pagarComCartaoNoCheckout('1111')
      cy.getBySel('checkout-cartao-1111').find('[data-cy="checkout-cartao-valor"]').should('have.value', '8.65')
      cy.getBySel('checkout-concluir').click()

      cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')
      cy.getBySel('pedido-pagamentos')
        .should('contain.text', `${cupomTroca} — ${brl(85)}`)
        .and('contain.text', `•••• 1111 — ${brl(8.65)}`)
    })
  })

  it('RF0037 - cupom promocional + cartão com o restante', () => {
    prepararCompra([{ tipo: 'PROMOCIONAL', valor: 20 }]).then(([promocional]) => {
      cy.selecionarCupomNoCheckout(promocional)
      cy.getBySel('checkout-restante').should('have.text', brl(73.65))

      cy.pagarComCartaoNoCheckout('1111')
      cy.getBySel('checkout-concluir').click()

      cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')
      cy.getBySel('pedido-pagamentos').should('contain.text', `Cupom promocional ${promocional}`)
    })
  })

  it('RN0033 - recusa mais de um cupom promocional na mesma compra', () => {
    prepararCompra([
      { tipo: 'PROMOCIONAL', valor: 10 },
      { tipo: 'PROMOCIONAL', valor: 5 },
    ]).then(([promo1, promo2]) => {
      cy.selecionarCupomNoCheckout(promo1)
      cy.selecionarCupomNoCheckout(promo2)
      cy.pagarComCartaoNoCheckout('1111')
      cy.getBySel('checkout-concluir').click()

      cy.getBySel('feedback-erro').should('contain.text', 'Apenas um cupom promocional pode ser utilizado por compra')
      cy.getBySel('pedido-status').should('not.exist')
    })
  })

  it('RN0035 - com cupom, recusa cartão abaixo de R$ 10,00 se o restante após os cupons não for inferior ao mínimo', () => {
    prepararCompra([{ tipo: 'TROCA', valor: 50 }], true).then(([cupomTroca]) => {
      cy.selecionarCupomNoCheckout(cupomTroca)
      cy.getBySel('checkout-restante').should('have.text', brl(43.65))

      cy.pagarComCartaoNoCheckout('1111', 38.65)
      cy.pagarComCartaoNoCheckout('4444', 5)
      cy.getBySel('checkout-concluir').click()

      cy.getBySel('feedback-erro').should('contain.text', 'Cada cartão precisa receber ao menos R$ 10,00')
      cy.getBySel('pedido-status').should('not.exist')
    })
  })
})
