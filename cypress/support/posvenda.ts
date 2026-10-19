/* Comandos de apoio aos testes de pós-venda (validação do pagamento, entrega,
   trocas e bloqueio do carrinho). O arrange usa as funcionalidades já
   implementadas, pela API: cadastro, carrinho, finalização da compra e as
   ações do administrador que levam o pedido até o estado necessário. As ações
   sob teste em cada spec acontecem pela interface. */

import type { ProdutoTeste } from './vendas'

export type PedidoTeste = {
  id: string
  numero: string
  status: string
  total: number
  itens: { productId: string; nome: string; quantidade: number; quantidadeTrocada: number }[]
  autorizacao?: { aprovado: boolean; mensagem: string }
}

export type TrocaTeste = { id: string; numero: string; status: string; valor: number; cupomGerado?: { codigo: string; valor: number } }

export type ProdutoConsultado = { id: string; estoque: number; disponivel: number }

export type ParametrosSistema = { prazoBloqueioCarrinhoMinutos: number; avisoAntesExpiracaoMinutos: number } & Record<string, unknown>

export type ClienteTeste = Record<string, unknown> & { id: string; email: string }

export type CompraViaApi = {
  itens: { produto: ProdutoTeste; quantidade: number }[]
  cartaoNumero?: string // RN0038 - o cartão final 0002 é recusado pela operadora simulada
}

/* cartão de teste que a operadora simulada sempre recusa (RN0038) */
export const CARTAO_RECUSADO = '4000000000000002'

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`

/* a validação do pagamento roda alguns segundos depois da finalização (RN0037) */
const TENTATIVAS_STATUS = 20
const INTERVALO_STATUS_MS = 3000

function requisicaoAdmin<T>(method: Cypress.HttpMethod, caminho: string, body?: Cypress.RequestBody) {
  return cy.tokenAdminViaApi().then((token) =>
    cy
      .request({ method, url: api(caminho), headers: { Authorization: `Bearer ${token}` }, body })
      .its('body') as unknown as Cypress.Chainable<T>
  )
}

/* RF0033 a RF0038 - carrinho + finalização com o endereço e um cartão do cliente */
Cypress.Commands.add('finalizarCompraViaApi', (cliente: ClienteTeste, compra: CompraViaApi) => {
  const enderecoId = (cliente.enderecos as { id: string }[])[0].id

  return cy.criarCartaoViaApi(cliente.id, { numero: compra.cartaoNumero ?? '4111111111111111' }).then((cartao) =>
    cy.tokenClienteViaApi(cliente.email).then((token) => {
      const headers = { Authorization: `Bearer ${token}` }
      const base = api(`/api/clientes/${cliente.id}`)

      compra.itens.forEach(({ produto, quantidade }) =>
        cy.request({
          method: 'POST',
          url: `${base}/carrinho/itens`,
          headers,
          body: { productId: produto.id, quantidade },
        })
      )

      return cy.request({ url: `${base}/frete?enderecoId=${enderecoId}`, headers }).then((frete) => {
        const subtotal = compra.itens.reduce((soma, { produto, quantidade }) => soma + produto.preco * quantidade, 0)
        const total = Math.round((subtotal + Number(frete.body.valor)) * 100) / 100

        return cy
          .request({
            method: 'POST',
            url: `${base}/pedidos`,
            headers,
            body: { enderecoId, cupomIds: [], alocacoesCartao: [{ cartaoId: cartao.id, valor: total }] },
          })
          .its('body')
      })
    })
  )
})

Cypress.Commands.add('consultarPedidoViaApi', (clienteId: string, pedidoId: string) => {
  return cy.request(api(`/api/clientes/${clienteId}/pedidos/${pedidoId}`)).its('body')
})

/* RN0037 / RN0038 - espera a operadora simulada validar o pagamento */
Cypress.Commands.add('aguardarStatusPedido', (clienteId: string, pedidoId: string, status: string) => {
  const consultar = (tentativa: number): Cypress.Chainable<PedidoTeste> =>
    cy.consultarPedidoViaApi(clienteId, pedidoId).then((pedido) => {
      if (pedido.status === status) {
        return cy.wrap(pedido)
      }
      if (tentativa >= TENTATIVAS_STATUS) {
        throw new Error(`O pedido ${pedido.numero} continua ${pedido.status}; esperado ${status}.`)
      }
      cy.wait(INTERVALO_STATUS_MS, { log: false })
      return consultar(tentativa + 1)
    })

  return consultar(1)
})

/* RF0039 / RF0040 - ações do administrador sobre a venda */
Cypress.Commands.add('despacharPedidoViaApi', (pedidoId: string) =>
  requisicaoAdmin<PedidoTeste>('PATCH', `/api/admin/pedidos/${pedidoId}/despacho`)
)

Cypress.Commands.add('confirmarEntregaViaApi', (pedidoId: string) =>
  requisicaoAdmin<PedidoTeste>('PATCH', `/api/admin/pedidos/${pedidoId}/entrega`)
)

/* Compra já aprovada, despachada e entregue: ponto de partida das trocas (RN0043) */
Cypress.Commands.add('pedidoEntregueViaApi', (cliente: ClienteTeste, compra: CompraViaApi) => {
  return cy.finalizarCompraViaApi(cliente, compra).then((pedido) =>
    cy
      .aguardarStatusPedido(cliente.id, pedido.id, 'APROVADA')
      .then(() => cy.despacharPedidoViaApi(pedido.id))
      .then(() => cy.confirmarEntregaViaApi(pedido.id))
  )
})

/* RF0041 / RF0042 - solicitação e avaliação da troca */
Cypress.Commands.add(
  'solicitarTrocaViaApi',
  (clienteId: string, pedidoId: string, itens: { productId: string; quantidade: number }[]) =>
    cy.request('POST', api(`/api/clientes/${clienteId}/pedidos/${pedidoId}/trocas`), { itens }).its('body')
)

Cypress.Commands.add('avaliarTrocaViaApi', (trocaId: string, autorizar: boolean) =>
  requisicaoAdmin<TrocaTeste>('PATCH', `/api/admin/trocas/${trocaId}/autorizacao`, { autorizar })
)

Cypress.Commands.add('consultarProdutoViaApi', (produtoId: string) => {
  return cy.request(api(`/api/produtos/${produtoId}`)).its('body')
})

Cypress.Commands.add('consultarParametrosViaApi', () =>
  requisicaoAdmin<ParametrosSistema>('GET', '/api/admin/parametros')
)

Cypress.Commands.add('alterarParametrosViaApi', (parametros: ParametrosSistema) =>
  requisicaoAdmin<ParametrosSistema>('PUT', '/api/admin/parametros', parametros)
)

/* RN0044 - recua o horário de inclusão dos itens do carrinho */
Cypress.Commands.add('envelhecerCarrinho', (clienteId: string, minutos: number) => {
  cy.task('envelhecerCarrinho', { clienteId, minutos })
})

/* RN0032 - mudança de estoque físico do produto */
Cypress.Commands.add('definirEstoque', (produtoId: string, estoque: number) => {
  cy.task('definirEstoque', { produtoId, estoque })
})

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      finalizarCompraViaApi(cliente: ClienteTeste, compra: CompraViaApi): Chainable<PedidoTeste>
      consultarPedidoViaApi(clienteId: string, pedidoId: string): Chainable<PedidoTeste>
      aguardarStatusPedido(clienteId: string, pedidoId: string, status: string): Chainable<PedidoTeste>
      despacharPedidoViaApi(pedidoId: string): Chainable<PedidoTeste>
      confirmarEntregaViaApi(pedidoId: string): Chainable<PedidoTeste>
      pedidoEntregueViaApi(cliente: ClienteTeste, compra: CompraViaApi): Chainable<PedidoTeste>
      solicitarTrocaViaApi(
        clienteId: string,
        pedidoId: string,
        itens: { productId: string; quantidade: number }[]
      ): Chainable<TrocaTeste>
      avaliarTrocaViaApi(trocaId: string, autorizar: boolean): Chainable<TrocaTeste>
      consultarProdutoViaApi(produtoId: string): Chainable<ProdutoConsultado>
      consultarParametrosViaApi(): Chainable<ParametrosSistema>
      alterarParametrosViaApi(parametros: ParametrosSistema): Chainable<ParametrosSistema>
      envelhecerCarrinho(clienteId: string, minutos: number): Chainable<void>
      definirEstoque(produtoId: string, estoque: number): Chainable<void>
    }
  }
}
