/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'
import type { ClienteTeste, PedidoTeste } from '../../support/posvenda'

/* Trocas (o DRS trata a devolução como troca de toda a compra) e geração do
   cupom de troca.
   RF0041 - solicitar troca escolhendo itens e quantidades
   RN0043 - somente compras ENTREGUES podem ser trocadas
   RN0041 - troca de toda a compra: o pedido inteiro passa a EM TROCA
   RF0042 / RN0046 - autorizar (ou negar) a troca, com notificação ao cliente
   RF0043 - visualizar os pedidos de troca
   RF0044 - confirmar o recebimento, com ou sem retorno dos itens ao estoque
   RF0045 - gerar o cupom de troca no valor dos itens trocados
   Decisão de projeto: a troca negada fica com status TROCA NEGADA e libera os
   itens para uma nova solicitação. */

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`
const NUMERO_TROCA = /TRC-\d+/
const CODIGO_CUPOM_TROCA = /TROCA-[A-Z0-9]+/

function abrirMeusPedidos() {
  cy.getBySel('header-nav-pedidos').click()
}

/* RF0041 - pela tela de pedidos, escolhe as quantidades e envia a solicitação */
function solicitarTrocaPelaTela(pedido: PedidoTeste, quantidades: Record<string, number>) {
  cy.getBySel(`pedido-${pedido.numero}`).find('[data-cy="pedido-solicitar-troca"]').click()
  Object.entries(quantidades).forEach(([productId, quantidade]) => {
    cy.getBySel(`troca-item-${productId}`).find('[data-cy="troca-quantidade"]').type(`{selectall}${quantidade}`)
  })
  cy.getBySel('troca-confirmar').click()
  return cy
    .getBySel('feedback-sucesso')
    .should('contain.text', 'registrada com status EM TROCA')
    .invoke('text')
    .then((texto) => texto.match(NUMERO_TROCA)![0])
}

function abrirTrocasDoAdmin() {
  cy.loginComoAdmin()
  cy.getBySel('admin-nav-trocas').click()
}

describe('Pós-venda - Trocas e cupom de troca', () => {
  let serum: ProdutoTeste // R$ 40,00
  let creme: ProdutoTeste // R$ 80,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 25, estoque: 10 }).then((criado) => (serum = criado))
    cy.criarProdutoViaApi({ custo: 50, estoque: 10 }).then((criado) => (creme = criado))
  })

  it('RN0043 - compra que ainda não foi entregue não pode ser trocada', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.finalizarCompraViaApi(cliente, { itens: [{ produto: serum, quantidade: 1 }] }).then((pedido) => {
        cy.aguardarStatusPedido(cliente.id, pedido.id, 'APROVADA')

        cy.loginComoCliente(cliente.email)
        abrirMeusPedidos()
        cy.getBySel(`pedido-${pedido.numero}`).within(() => {
          cy.getBySel('pedido-status').should('have.text', 'APROVADA')
          cy.getBySel('pedido-solicitar-troca').should('not.exist')
        })

        cy.request({
          method: 'POST',
          url: api(`/api/clientes/${cliente.id}/pedidos/${pedido.id}/trocas`),
          body: { itens: [{ productId: serum.id, quantidade: 1 }] },
          failOnStatusCode: false,
        }).then((resposta) => {
          expect(resposta.status).to.eq(422)
          expect(resposta.body.erro).to.eq(
            `Somente compras com status ENTREGUE podem receber solicitação de troca. O pedido ${pedido.numero} está APROVADA.`
          )
        })
      })
    })
  })

  it('RF0041 a RF0045 - troca parcial autorizada, recebida com retorno ao estoque e cupom gerado', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.pedidoEntregueViaApi(cliente, {
        itens: [
          { produto: serum, quantidade: 2 },
          { produto: creme, quantidade: 1 },
        ],
      }).then((pedido) => {
        // RF0041 - o cliente escolhe 1 das 2 unidades do sérum
        cy.loginComoCliente(cliente.email)
        abrirMeusPedidos()

        // sem nenhum item escolhido a solicitação não é enviada
        cy.getBySel(`pedido-${pedido.numero}`).find('[data-cy="pedido-solicitar-troca"]').click()
        cy.getBySel('troca-confirmar').click()
        cy.getBySel('troca-erros').should('contain.text', 'Selecione ao menos um item e a quantidade a trocar.')
        cy.contains('button', 'Cancelar').click()

        solicitarTrocaPelaTela(pedido, { [serum.id]: 1 }).then((numeroTroca) => {
          cy.getBySel(`troca-${numeroTroca}`).within(() => {
            cy.getBySel('troca-status').should('have.text', 'EM TROCA')
            cy.get('td.price').should('have.text', brl(40))
          })
          // troca parcial: a compra continua ENTREGUE, com a unidade marcada
          cy.getBySel(`pedido-${pedido.numero}`).within(() => {
            cy.getBySel('pedido-status').should('have.text', 'ENTREGUE')
            cy.contains(`2× ${serum.nome}`).should('contain.text', '(1 em troca)')
          })

          // RF0043 / RF0042 - o administrador vê a solicitação e autoriza
          abrirTrocasDoAdmin()
          cy.getBySel(`admin-troca-${numeroTroca}`).within(() => {
            cy.getBySel('admin-troca-status').should('have.text', 'EM TROCA')
            cy.getBySel('admin-troca-valor').should('contain.text', brl(40))
            cy.contains('Solicitação parcial de itens da compra.').should('be.visible')
            cy.getBySel('admin-troca-autorizar').click()
          })
          cy.getBySel('feedback-sucesso').should('have.text', `Troca ${numeroTroca} autorizada. O cliente foi notificado.`)
          cy.getBySel(`admin-troca-${numeroTroca}`).find('[data-cy="admin-troca-status"]').should('have.text', 'TROCA AUTORIZADA')

          // RF0044 - recebimento com retorno ao estoque (8 após a venda -> 9)
          cy.consultarProdutoViaApi(serum.id).its('estoque').should('eq', 8)
          cy.getBySel(`admin-troca-${numeroTroca}`).within(() => {
            cy.getBySel('admin-troca-retorna-estoque').should('be.checked')
            cy.getBySel('admin-troca-receber').click()
          })
          cy.getBySel('feedback-sucesso')
            .should('contain.text', `Recebimento da troca ${numeroTroca} confirmado.`)
            .and('contain.text', `de ${brl(40)} gerado para o cliente`)
            .invoke('text')
            .then((texto) => {
              const codigoCupom = texto.match(CODIGO_CUPOM_TROCA)![0]

              cy.consultarProdutoViaApi(serum.id).its('estoque').should('eq', 9)

              cy.getBySel('trocas-mostrar-concluidas').check()
              cy.getBySel(`admin-troca-${numeroTroca}`).within(() => {
                cy.getBySel('admin-troca-status').should('have.text', 'TROCADO')
                cy.getBySel('admin-troca-concluida').should('contain.text', 'retornaram ao estoque')
              })

              // RF0045 / RN0046 - o cliente é notificado e o cupom fica disponível no perfil
              cy.loginComoCliente(cliente.email)
              cy.getBySel('header-notificacoes').click()
              cy.getBySel('notificacoes-painel')
                .should('contain.text', `Troca ${numeroTroca} autorizada`)
                .and('contain.text', `Cupom de troca ${codigoCupom} disponível`)
              cy.getBySel('header-notificacoes').click()

              cy.getBySel('header-conta').click()
              cy.getBySel('conta-aba-cupons').click()
              cy.getBySel(`conta-cupom-${codigoCupom}`)
                .should('contain.text', 'cupom de troca')
                .and('contain.text', brl(40))

              abrirMeusPedidos()
              cy.getBySel(`troca-${numeroTroca}`).find('[data-cy="troca-status"]').should('have.text', 'TROCADO')
            })
        })
      })
    })
  })

  it('RF0044 - recebimento sem retorno dos itens ao estoque', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.pedidoEntregueViaApi(cliente, { itens: [{ produto: creme, quantidade: 2 }] }).then((pedido) => {
        cy.solicitarTrocaViaApi(cliente.id, pedido.id, [{ productId: creme.id, quantidade: 1 }]).then((troca) => {
          cy.avaliarTrocaViaApi(troca.id, true)

          abrirTrocasDoAdmin()
          cy.getBySel(`admin-troca-${troca.numero}`).within(() => {
            cy.getBySel('admin-troca-status').should('have.text', 'TROCA AUTORIZADA')
            cy.getBySel('admin-troca-retorna-estoque').uncheck()
            cy.getBySel('admin-troca-receber').click()
          })
          cy.getBySel('feedback-sucesso').should('contain.text', `de ${brl(80)} gerado para o cliente`)

          // o item não volta ao estoque (8 após a venda continua 8), mas o cupom é gerado
          cy.consultarProdutoViaApi(creme.id).its('estoque').should('eq', 8)
          cy.getBySel('trocas-mostrar-concluidas').check()
          cy.getBySel(`admin-troca-${troca.numero}`)
            .find('[data-cy="admin-troca-concluida"]')
            .should('contain.text', 'não retornaram ao estoque')
        })
      })
    })
  })

  it('RF0042 - troca negada fica TROCA NEGADA e os itens podem ser solicitados de novo', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.pedidoEntregueViaApi(cliente, { itens: [{ produto: serum, quantidade: 2 }] }).then((pedido) => {
        cy.solicitarTrocaViaApi(cliente.id, pedido.id, [{ productId: serum.id, quantidade: 2 }]).then((troca) => {
          abrirTrocasDoAdmin()
          cy.getBySel(`admin-troca-${troca.numero}`).find('[data-cy="admin-troca-negar"]').click()
          cy.getBySel('feedback-sucesso').should('have.text', `Troca ${troca.numero} negada. O cliente foi notificado.`)

          // sai da lista de trocas em processo e aparece entre as concluídas/negadas
          cy.getBySel(`admin-troca-${troca.numero}`).should('not.exist')
          cy.getBySel('trocas-mostrar-concluidas').check()
          cy.getBySel(`admin-troca-${troca.numero}`)
            .find('[data-cy="admin-troca-status"]')
            .should('have.text', 'TROCA NEGADA')

          cy.loginComoCliente(cliente.email)
          cy.getBySel('header-notificacoes').click()
          cy.getBySel('notificacoes-painel').should('contain.text', `Troca ${troca.numero} negada`)
          cy.getBySel('header-notificacoes').click()

          abrirMeusPedidos()
          cy.getBySel(`troca-${troca.numero}`).find('[data-cy="troca-status"]').should('have.text', 'TROCA NEGADA')
          cy.getBySel(`pedido-${pedido.numero}`).within(() => {
            cy.getBySel('pedido-status').should('have.text', 'ENTREGUE')
            cy.contains(`2× ${serum.nome}`).should('not.contain.text', 'em troca')
          })

          // as unidades voltaram a ficar disponíveis para uma nova solicitação
          solicitarTrocaPelaTela(pedido as PedidoTeste, { [serum.id]: 2 }).should('match', NUMERO_TROCA)
        })
      })
    })
  })

  it('RN0041 - troca de toda a compra muda o status do pedido até TROCADO', () => {
    cy.criarClienteViaApi().then((cliente: ClienteTeste) => {
      cy.pedidoEntregueViaApi(cliente, { itens: [{ produto: serum, quantidade: 1 }] }).then((pedido) => {
        cy.loginComoCliente(cliente.email)
        abrirMeusPedidos()

        solicitarTrocaPelaTela(pedido, { [serum.id]: 1 }).then((numeroTroca) => {
          cy.getBySel(`pedido-${pedido.numero}`).find('[data-cy="pedido-status"]').should('have.text', 'EM TROCA')

          abrirTrocasDoAdmin()
          cy.getBySel(`admin-troca-${numeroTroca}`).within(() => {
            cy.contains('Solicitação cobre a compra inteira.').should('be.visible')
            cy.getBySel('admin-troca-autorizar').click()
          })
          // só consulta a API depois que a tela confirmou a autorização (o PATCH já terminou)
          cy.getBySel('feedback-sucesso').should('have.text', `Troca ${numeroTroca} autorizada. O cliente foi notificado.`)
          cy.getBySel(`admin-troca-${numeroTroca}`)
            .find('[data-cy="admin-troca-status"]')
            .should('have.text', 'TROCA AUTORIZADA')
          cy.consultarPedidoViaApi(cliente.id, pedido.id).its('status').should('eq', 'TROCA_AUTORIZADA')

          cy.getBySel(`admin-troca-${numeroTroca}`).find('[data-cy="admin-troca-receber"]').click()
          // RF0045 - o cupom vale o valor dos itens (R$ 40,00), sem o frete
          cy.getBySel('feedback-sucesso').should('contain.text', `de ${brl(40)} gerado para o cliente`)

          cy.loginComoCliente(cliente.email)
          abrirMeusPedidos()
          cy.getBySel(`pedido-${pedido.numero}`).within(() => {
            cy.getBySel('pedido-status').should('have.text', 'TROCADO')
            cy.getBySel('pedido-solicitar-troca').should('not.exist')
            cy.getBySel('pedido-detalhes').click()
            cy.getBySel('pedido-historico')
              .should('contain.text', 'EM TROCA')
              .and('contain.text', 'TROCA AUTORIZADA')
              .and('contain.text', 'TROCADO')
          })
        })
      })
    })
  })
})
