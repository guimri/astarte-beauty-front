/// <reference types="cypress" />

import { brl, type ProdutoTeste } from '../../support/vendas'

/* Roteiro 3 e 7 - compra com novo endereço e novo cartão cadastrados durante o
   processo, incorporados ao perfil do cliente.
   RF0035 + RN0023 - novo endereço de entrega, com composição obrigatória e
                      possibilidade de incorporar ao perfil
   RF0036 + RN0024/RN0025 - novo cartão, com composição e bandeira registrada e
                      possibilidade de incorporar ao perfil
   RF0034 - frete recalculado para o CEP do novo endereço
   RF0038 - status EM PROCESSAMENTO

   Frete: CEP 20040-020 = região 2 (RJ/ES), R$ 18,90 + R$ 3,40/kg; 1 unidade de
   200 g é cobrada pelo peso mínimo de 0,3 kg -> R$ 19,92. */

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`

function preencherNovoEndereco(opcoes: { semCep?: boolean } = {}) {
  cy.getBySel('checkout-novo-endereco').click()
  cy.getBySel('checkout-form-endereco').within(() => {
    cy.getBySel('endereco-nome').type('Trabalho')
    cy.getBySel('endereco-tipo-residencia').select('Comercial')
    cy.getBySel('endereco-tipo-logradouro').select('Avenida')
    cy.getBySel('endereco-logradouro').type('Avenida Rio Branco')
    cy.getBySel('endereco-numero').type('156')
    cy.getBySel('endereco-bairro').type('Centro')
    if (!opcoes.semCep) {
      cy.getBySel('endereco-cep').type('20040020')
    }
    cy.getBySel('endereco-cidade').type('Rio de Janeiro')
    cy.getBySel('endereco-estado').type('RJ')
    cy.getBySel('endereco-pais').type('Brasil')
  })
}

function preencherNovoCartao() {
  cy.getBySel('checkout-novo-cartao').click()
  cy.getBySel('checkout-form-cartao').within(() => {
    cy.getBySel('cartao-numero').type('5555555555554444')
    cy.getBySel('cartao-nome').type('CLIENTE TESTE')
    cy.getBySel('cartao-bandeira').select('Mastercard')
    cy.getBySel('cartao-validade').type('082030')
    cy.getBySel('cartao-cvv').type('321')
  })
}

describe('Vendas - Compra com novo endereço e novo cartão', () => {
  let creme: ProdutoTeste // R$ 80,00

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 50, estoque: 10 }).then((produto) => (creme = produto))
  })

  it('RF0035/RF0036 - cadastra endereço e cartão durante a compra e os incorpora ao perfil', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(creme, 1)
      cy.irParaCheckout()

      preencherNovoEndereco()
      cy.getBySel('checkout-incorporar-endereco').should('be.checked')
      cy.getBySel('checkout-usar-endereco').click()
      cy.getBySel('checkout-endereco-novo').should('contain.text', 'será incorporado ao perfil')
      cy.getBySel('checkout-frete-valor').should('have.text', brl(19.92))
      cy.getBySel('checkout-total').should('have.text', brl(80 + 19.92))

      preencherNovoCartao()
      cy.getBySel('checkout-incorporar-cartao').should('be.checked')
      cy.getBySel('checkout-usar-cartao').click()
      cy.getBySel('checkout-cartao-4444').should('contain.text', 'novo, será incorporado ao perfil')
      cy.pagarComCartaoNoCheckout('4444')

      cy.getBySel('checkout-concluir').click()
      cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')
      cy.getBySel('pedido-total').should('have.text', brl(99.92))

      // incorporados ao perfil: aparecem na conta do cliente
      cy.getBySel('header-conta').click()
      cy.getBySel('conta-aba-enderecos').click()
      cy.getBySel('conta-endereco').should('have.length', 2).and('contain.text', 'Trabalho')
      cy.getBySel('conta-aba-cartoes').click()
      cy.getBySel('conta-cartao').should('have.length', 1).and('contain.text', 'Mastercard •••• 4444')
    })
  })

  it('RF0035/RF0036 - usa endereço e cartão novos só nesta compra, sem incorporar ao perfil', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(creme, 1)
      cy.irParaCheckout()

      preencherNovoEndereco()
      cy.getBySel('checkout-incorporar-endereco').uncheck()
      cy.getBySel('checkout-usar-endereco').click()
      cy.getBySel('checkout-endereco-novo').should('contain.text', 'somente nesta compra')

      preencherNovoCartao()
      cy.getBySel('checkout-incorporar-cartao').uncheck()
      cy.getBySel('checkout-usar-cartao').click()
      cy.pagarComCartaoNoCheckout('4444')

      cy.getBySel('checkout-concluir').click()
      cy.getBySel('pedido-status').should('have.text', 'EM PROCESSAMENTO')

      cy.request(api(`/api/clientes/${cliente.id}/enderecos`)).its('body').should('have.length', 1)
      cy.request(api(`/api/clientes/${cliente.id}/cartoes`)).its('body').should('have.length', 0)
    })
  })

  it('RN0023 - não aceita novo endereço sem os campos obrigatórios', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(creme, 1)
      cy.irParaCheckout()

      preencherNovoEndereco({ semCep: true })
      cy.getBySel('checkout-usar-endereco').click()

      cy.getBySel('feedback-erro').should('contain.text', 'Campos obrigatórios pendentes').and('contain.text', 'CEP')
      cy.getBySel('checkout-endereco-novo').should('not.exist')
    })
  })

  it('RN0025 - não aceita cartão de bandeira não registrada no sistema', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.request({
        method: 'POST',
        url: api(`/api/clientes/${cliente.id}/cartoes`),
        failOnStatusCode: false,
        body: {
          numero: '36000000000008',
          nomeTitular: 'CLIENTE TESTE',
          bandeira: 'Diners',
          cvv: '123',
          validade: '12/2031',
          preferencial: false,
        },
      }).then((resposta) => {
        expect(resposta.status).to.eq(422)
        expect(resposta.body.erro).to.contain('Bandeira não registrada')
      })
    })
  })
})
