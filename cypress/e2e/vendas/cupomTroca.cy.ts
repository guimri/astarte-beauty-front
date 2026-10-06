/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'

/* Roteiro 6 - uso de cupons cujo valor supera o da compra, com emissão de
   cupom de troca para a diferença.
   RN0036 - gera cupom de troca com o excedente e não permite cupons desnecessários
   RN0035 - com os cupons cobrindo tudo, nenhum cartão é necessário

   Compra: 1 × R$ 80,00 + frete R$ 13,65 = R$ 93,65.
   Cupons de R$ 60,00 + R$ 50,00 = R$ 110,00 -> nenhum é dispensável sozinho
   (110 - 60 = 50 e 110 - 50 = 60, ambos < 93,65) -> troco de R$ 16,35. */

describe('Vendas - Cupom de troca pelo excedente dos cupons', () => {
  let creme: ProdutoTeste // R$ 80,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 50, estoque: 10 }).then((produto) => (creme = produto))
  })

  function prepararCompra(valoresCupons: number[]) {
    return cy.criarClienteViaApi().then((cliente) => {
      const endereco = (cliente.enderecos as { id: string }[])[0]
      const codigos: string[] = []
      valoresCupons.forEach((valor) =>
        cy.carregarCupomNaBase(cliente.id, 'TROCA', valor).then((criado) => codigos.push(criado.codigo))
      )

      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(creme, 1)
      cy.irParaCheckout()
      cy.selecionarEnderecoNoCheckout(endereco.id)
      cy.getBySel('checkout-total').should('have.text', brl(93.65))

      return cy.wrap(codigos)
    })
  }

  it('RN0036 - cupons acima do total geram cupom de troca com a diferença', () => {
    prepararCompra([60, 50]).then(([cupom60, cupom50]) => {
      cy.selecionarCupomNoCheckout(cupom60)
      cy.selecionarCupomNoCheckout(cupom50)

      cy.getBySel('checkout-restante').should('have.text', brl(0))
      cy.getBySel('checkout-aviso-troco').should('contain.text', brl(16.35))
      cy.getBySel('checkout-concluir').click()

      cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')
      cy.getBySel('pedido-cupom-troca-valor').should('have.text', brl(16.35))

      // o cupom gerado fica disponível na conta do cliente para compras futuras
      cy.getBySel('pedido-cupom-troca-codigo')
        .invoke('text')
        .then((codigoGerado) => {
          cy.getBySel('header-conta').click()
          cy.getBySel('conta-aba-cupons').click()
          cy.getBySel(`conta-cupom-${codigoGerado}`).should('contain.text', brl(16.35))
          // os cupons usados não estão mais disponíveis
          cy.getBySel(`conta-cupom-${cupom60}`).should('not.exist')
          cy.getBySel(`conta-cupom-${cupom50}`).should('not.exist')
        })
    })
  })

  it('RN0036 - não permite usar um cupom desnecessário para cobrir a compra', () => {
    prepararCompra([60, 50, 30]).then(([cupom60, cupom50, cupom30]) => {
      cy.selecionarCupomNoCheckout(cupom60)
      cy.selecionarCupomNoCheckout(cupom50)
      cy.selecionarCupomNoCheckout(cupom30)
      cy.getBySel('checkout-concluir').click()

      // 60 + 50 já cobrem R$ 93,65: o cupom de R$ 30,00 é desnecessário
      cy.getBySel('feedback-erro')
        .should('contain.text', `O cupom ${cupom30} é desnecessário para esta compra`)
      cy.getBySel('pedido-status').should('not.exist')
    })
  })
})
