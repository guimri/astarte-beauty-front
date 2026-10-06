/// <reference types="cypress" />

/* RF0023 - inativar cadastro de cliente (soft delete, preserva histórico).
   Exclusão real (fora do DRS original, exigida pelo enunciado da entrega para
   distinguir inativação de exclusão): só é permitida quando o cliente não tem
   pedidos vinculados; com pedido (RF0025 - transações do cliente), a exclusão
   é bloqueada e o caminho é a inativação. */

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

  it('Exclusão - bloqueia a exclusão de cliente com pedido vinculado', () => {
    const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`

    cy.criarProdutoViaApi({ custo: 50, estoque: 5 }).then((produto) => {
      cy.criarClienteViaApi().then((cliente) => {
        const enderecoId = (cliente.enderecos as { id: string }[])[0].id

        cy.criarCartaoViaApi(cliente.id, { numero: '4111111111111111', preferencial: true }).then((cartao) => {
          cy.request('POST', api(`/api/clientes/${cliente.id}/carrinho/itens`), { productId: produto.id, quantidade: 1 })
          cy.request(api(`/api/clientes/${cliente.id}/frete?enderecoId=${enderecoId}`)).then((frete) => {
            cy.request('POST', api(`/api/clientes/${cliente.id}/pedidos`), {
              enderecoId,
              cupomIds: [],
              alocacoesCartao: [{ cartaoId: cartao.id, valor: Number((produto.preco + frete.body.valor).toFixed(2)) }],
            })
          })
        })

        cy.loginComoAdmin()
        cy.irParaDetalheDoCliente(cliente.id as string)

        cy.getBySel('cliente-excluir').click()
        cy.getBySel('cliente-confirmar-exclusao').click()

        cy.getBySel('feedback-erro').should('contain.text', 'possui pedidos vinculados')
        cy.location('pathname').should('eq', `/admin/clientes/${cliente.id}`)
      })
    })
  })
})