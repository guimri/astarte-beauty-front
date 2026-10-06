/// <reference types="cypress" />

/* RNF0011 - toda consulta do usuário responde em no máximo 1 segundo
   RNF0012 - toda escrita registra data, hora, usuário responsável e os dados alterados

   Aqui a compra é feita direto pela API (já coberta pela interface nos demais
   specs), para medir as consultas e conferir o log gerado. */

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`
const LIMITE_MS = 1000

describe('Vendas - Requisitos não funcionais', () => {
  let cliente: { id: string; email: string; enderecos: { id: string }[] }
  let token: string
  let produtoId: string

  beforeEach(() => {
    cy.criarProdutoViaApi({ custo: 50, estoque: 10 }).then((produto) => (produtoId = produto.id))
    cy.criarClienteViaApi().then((criado) => {
      cliente = criado as unknown as typeof cliente
      cy.tokenClienteViaApi(cliente.email).then((t) => (token = t))
    })
  })

  function comToken(method: 'GET' | 'POST', url: string, body?: object) {
    return cy.request({ method, url: api(url), body, headers: { Authorization: `Bearer ${token}` } })
  }

  it('RNF0011 - consultas do fluxo de compra respondem em até 1 segundo', () => {
    comToken('POST', `/api/clientes/${cliente.id}/carrinho/itens`, { productId: produtoId, quantidade: 1 })

    const consultas = [
      '/api/produtos?ativo=true',
      `/api/produtos/${produtoId}`,
      `/api/clientes/${cliente.id}/carrinho`,
      `/api/clientes/${cliente.id}/enderecos`,
      `/api/clientes/${cliente.id}/cartoes`,
      `/api/clientes/${cliente.id}/cupons`,
      `/api/clientes/${cliente.id}/frete?cep=08710-000`,
      `/api/clientes/${cliente.id}/pedidos`,
    ]

    consultas.forEach((url) => {
      comToken('GET', url).then((resposta) => {
        expect(resposta.status).to.eq(200)
        expect(resposta.duration, `tempo de ${url}`).to.be.lessThan(LIMITE_MS)
      })
    })
  })

  it('RNF0012 - a finalização da compra registra log com data, hora, usuário e dados', () => {
    cy.criarCartaoViaApi(cliente.id, { numero: '4111111111111111', preferencial: true }).then((cartao) => {
      comToken('POST', `/api/clientes/${cliente.id}/carrinho/itens`, { productId: produtoId, quantidade: 1 })
      comToken('GET', `/api/clientes/${cliente.id}/frete?enderecoId=${cliente.enderecos[0].id}`).then((frete) => {
        const total = Number((80 + frete.body.valor).toFixed(2))

        comToken('POST', `/api/clientes/${cliente.id}/pedidos`, {
          enderecoId: cliente.enderecos[0].id,
          cupomIds: [],
          alocacoesCartao: [{ cartaoId: cartao.id, valor: total }],
        }).then((pedido) => {
          expect(pedido.body.status).to.eq('EM_PROCESSAMENTO')

          cy.tokenAdminViaApi().then((tokenAdmin) => {
            cy.request({
              url: api('/api/admin/logs?entidade=Order'),
              headers: { Authorization: `Bearer ${tokenAdmin}` },
            }).then((logs) => {
              const registro = logs.body.find((log: { descricao: string }) =>
                log.descricao.includes(pedido.body.numero)
              )

              expect(registro, 'log do pedido').to.exist
              expect(registro.operacao).to.eq('INSERCAO')
              expect(registro.usuario).to.eq(cliente.email)
              expect(registro.dataHora).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/)
              const dados = JSON.parse(registro.dados)
              expect(dados.numero).to.eq(pedido.body.numero)
              expect(dados.total).to.eq(total)
              expect(dados.status).to.eq('EM_PROCESSAMENTO')
            })

            // a inclusão no carrinho também foi registrada com os dados alterados
            cy.request({
              url: api('/api/admin/logs?entidade=CartItem'),
              headers: { Authorization: `Bearer ${tokenAdmin}` },
            }).then((logs) => {
              const registro = logs.body.find(
                (log: { usuario: string; dados: string }) =>
                  log.usuario === cliente.email && log.dados.includes(produtoId)
              )
              expect(registro, 'log do carrinho').to.exist
              expect(registro.operacao).to.eq('INSERCAO')
            })
          })
        })
      })
    })
  })
})
