/// <reference types="cypress" />

import type { ProdutoTeste } from '../../support/vendas'
import { CARTAO_RECUSADO } from '../../support/posvenda'

/* Validação do pagamento pela operadora de cartão (simulada).
   RN0037 - pagamento autorizado: o pedido passa de EM PROCESSAMENTO para APROVADA
   RN0038 - pagamento recusado: o pedido passa para REPROVADA
   RF0053 - baixa no estoque após a aprovação da compra
   RN0028 - compra reprovada libera as unidades reservadas

   A operadora simulada valida o pedido alguns segundos depois da finalização
   e recusa sempre o cartão final 0002. */

const ESPERA_VALIDACAO = { timeout: 60000 }
/* as notificações são relidas da API a cada 15 s */
const ESPERA_NOTIFICACAO = { timeout: 20000 }

describe('Pós-venda - Validação do pagamento pela operadora', () => {
  let produto: ProdutoTeste // R$ 40,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 25, estoque: 10 }).then((criado) => (produto = criado))
  })

  it('RN0037/RF0053 - pagamento autorizado deixa o pedido APROVADA e dá baixa no estoque', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)

      cy.finalizarCompraViaApi(cliente, { itens: [{ produto, quantidade: 2 }] }).then((pedido) => {
        // enquanto o pagamento é validado, as unidades seguem reservadas
        cy.consultarProdutoViaApi(produto.id).then((atual) => {
          expect(atual.estoque).to.eq(10)
          expect(atual.disponivel).to.eq(8)
        })

        cy.getBySel('header-nav-pedidos').click()
        cy.getBySel(`pedido-${pedido.numero}`).within(() => {
          cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')

          cy.getBySel('pedido-status', ESPERA_VALIDACAO).should('have.text', 'APROVADA')
          cy.getBySel('pedido-autorizacao').should('contain.text', 'Pagamento autorizado pela operadora')

          cy.getBySel('pedido-detalhes').click()
          cy.getBySel('pedido-historico')
            .should('contain.text', 'EM PROCESSAMENTO')
            .and('contain.text', 'APROVADA')
            .and('contain.text', 'Operadora de cartão (simulada)')
        })

        // RF0053 - baixa definitiva: o estoque físico cai e a reserva é consumida
        cy.consultarProdutoViaApi(produto.id).then((atual) => {
          expect(atual.estoque).to.eq(8)
          expect(atual.disponivel).to.eq(8)
        })

        cy.getBySel('header-notificacoes').click()
        cy.getBySel('notificacoes-painel', ESPERA_NOTIFICACAO).should('contain.text', `Compra ${pedido.numero} aprovada`)
      })
    })
  })

  it('RN0038/RN0028 - pagamento recusado deixa o pedido REPROVADA e libera a reserva', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)

      cy.finalizarCompraViaApi(cliente, { itens: [{ produto, quantidade: 2 }], cartaoNumero: CARTAO_RECUSADO }).then(
        (pedido) => {
          cy.consultarProdutoViaApi(produto.id).its('disponivel').should('eq', 8)

          cy.getBySel('header-nav-pedidos').click()
          cy.getBySel(`pedido-${pedido.numero}`).within(() => {
            cy.getBySel('pedido-status', ESPERA_VALIDACAO).should('have.text', 'REPROVADA')
            cy.getBySel('pedido-autorizacao').should(
              'contain.text',
              'Operadora recusou a transação no cartão final 0002'
            )
            // compra reprovada não pode ser trocada
            cy.getBySel('pedido-solicitar-troca').should('not.exist')
          })

          // RN0028 - nada sai do estoque e as unidades voltam a ficar disponíveis
          cy.consultarProdutoViaApi(produto.id).then((atual) => {
            expect(atual.estoque).to.eq(10)
            expect(atual.disponivel).to.eq(10)
          })

          cy.getBySel('header-notificacoes').click()
          cy.getBySel('notificacoes-painel', ESPERA_NOTIFICACAO).should('contain.text', `Compra ${pedido.numero} reprovada`)
        }
      )
    })
  })
})
