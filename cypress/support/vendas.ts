/* Comandos de apoio aos testes de Vendas (criação de pedido).
   Preparação (arrange) direto pela API, usando as funcionalidades já
   implementadas: cadastro de produto + entrada em estoque (como administrador),
   cadastro de cartão do cliente. Cupons são carregados direto na base (task do
   cypress.config.ts), como permitido na entrega. As ações sob teste acontecem
   sempre pela interface. */

export const SENHA_CLIENTE_TESTE = 'SenhaForte@123'

/* Valores monetários exatamente como a interface os formata (com o espaço
   não separável do Intl). */
export function brl(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export type ProdutoTeste = { id: string; nome: string; preco: number; codigo: string }
export type CupomTeste = { id: string; codigo: string; tipo: 'TROCA' | 'PROMOCIONAL'; valor: number }

export type ProdutoTesteOpcoes = {
  nome?: string
  categorias?: string[] // RN0012 - padrão: Skincare
  custo: number // preço de venda = custo + 60% (grupo "Linha Essencial", RF0052)
  estoque: number // 0 = sem entrada em estoque
  pesoGramas?: number
}

export type CartaoTesteOpcoes = {
  numero: string
  bandeira?: string
  preferencial?: boolean
}

const api = (caminho: string) => `${Cypress.expose('apiUrl')}${caminho}`

function sufixoUnico() {
  return `${Date.now()}${Math.floor(Math.random() * 1000)}`
}

Cypress.Commands.add('tokenAdminViaApi', () => {
  return cy
    .request('POST', api('/api/auth/login'), { email: 'admin@astarte.com', senha: 'Admin@2026' })
    .its('body.token')
})

Cypress.Commands.add('tokenClienteViaApi', (email: string) => {
  return cy
    .request('POST', api('/api/auth/login'), { email, senha: SENHA_CLIENTE_TESTE })
    .its('body.token')
})

/* RF0011 + RF0051 - cadastra o produto e dá entrada em estoque */
Cypress.Commands.add('criarProdutoViaApi', (opcoes: ProdutoTesteOpcoes) => {
  const sufixo = sufixoUnico()

  return cy.tokenAdminViaApi().then((token) => {
    const auth = { Authorization: `Bearer ${token}` }

    return cy.request({ url: api('/api/admin/grupos-precificacao'), headers: auth }).then((grupos) => {
      const grupo = grupos.body.find((g: { nome: string }) => g.nome === 'Linha Essencial')

      return cy
        .request({
          method: 'POST',
          url: api('/api/admin/produtos'),
          headers: auth,
          body: {
            nome: opcoes.nome ?? `Sérum Teste ${sufixo}`,
            marca: 'Astarte',
            categorias: opcoes.categorias ?? ['Skincare'],
            tipoProduto: 'Sérum',
            fabricante: 'Astarte Labs',
            descricao: 'Produto criado pelos testes automatizados.',
            volume: '30 ml',
            indicacaoUso: 'Todos os tipos de pele',
            dimensoes: { altura: 10, largura: 4, profundidade: 4, peso: opcoes.pesoGramas ?? 200 },
            grupoPrecificacaoId: grupo.id,
            codigoBarras: `789${sufixo}`,
            custo: opcoes.custo,
          },
        })
        .then((produto) => {
          if (opcoes.estoque <= 0) {
            return cy.wrap(produto.body as ProdutoTeste)
          }

          return cy.request({ url: api('/api/admin/fornecedores'), headers: auth }).then((fornecedores) =>
            cy
              .request({
                method: 'POST',
                url: api('/api/admin/estoque'),
                headers: auth,
                body: {
                  produtoId: produto.body.id,
                  quantidade: opcoes.estoque,
                  valorCusto: opcoes.custo,
                  fornecedorId: fornecedores.body[0].id,
                  // data local (o backend recusa data futura; toISOString usa UTC e
                  // depois das 21h já seria o dia seguinte)
                  dataEntrada: new Date().toLocaleDateString('sv-SE'),
                },
              })
              .then(() => produto.body as ProdutoTeste)
          )
        })
    })
  })
})

/* RF0027 - cartão já cadastrado no perfil do cliente */
Cypress.Commands.add('criarCartaoViaApi', (clienteId: string, opcoes: CartaoTesteOpcoes) => {
  return cy
    .request('POST', api(`/api/clientes/${clienteId}/cartoes`), {
      numero: opcoes.numero,
      nomeTitular: 'CLIENTE TESTE',
      bandeira: opcoes.bandeira ?? 'Visa',
      cvv: '123',
      validade: '12/2031',
      preferencial: opcoes.preferencial ?? false,
    })
    .its('body')
})

/* Cupons de troca/promocionais carregados direto na base */
Cypress.Commands.add('carregarCupomNaBase', (clienteId: string, tipo: 'TROCA' | 'PROMOCIONAL', valor: number) => {
  const codigo = `${tipo === 'TROCA' ? 'TROCA' : 'PROMO'}-${sufixoUnico().slice(-7)}`
  return cy.task<CupomTeste>('inserirCupom', { clienteId, tipo, valor, codigo })
})

Cypress.Commands.add('loginComoCliente', (email: string) => {
  cy.login(email, SENHA_CLIENTE_TESTE)
  cy.location('pathname').should('eq', '/produtos')
})

/* RF0031/RF0032 - pelo catálogo, abre o produto e adiciona já com a quantidade escolhida */
Cypress.Commands.add('adicionarAoCarrinhoPelaTela', (produto: ProdutoTeste, quantidade = 1) => {
  cy.getBySel('header-nav-produtos').click()
  cy.getBySel('catalogo-busca').clear().type(produto.nome)
  cy.getBySel(`produto-card-${produto.id}`).click()
  cy.getBySel('produto-quantidade').should('have.text', '1')

  for (let i = 1; i < quantidade; i += 1) {
    cy.getBySel('produto-aumentar').click()
  }
  cy.getBySel('produto-quantidade').should('have.text', String(quantidade))

  cy.getBySel('produto-adicionar').click()
  cy.getBySel('feedback-sucesso').should('contain.text', `${quantidade} unidade(s) de ${produto.nome}`)
})

/* RF0033 - inicia a compra a partir do carrinho */
Cypress.Commands.add('irParaCheckout', () => {
  cy.getBySel('header-carrinho').click()
  cy.getBySel('carrinho-finalizar').click()
  cy.location('pathname').should('eq', '/checkout')
})

Cypress.Commands.add('selecionarEnderecoNoCheckout', (enderecoId: string) => {
  cy.getBySel(`checkout-endereco-${enderecoId}`).find('input').check()
  cy.getBySel('checkout-frete').should('be.visible')
})

Cypress.Commands.add('selecionarCupomNoCheckout', (codigo: string) => {
  cy.getBySel(`checkout-cupom-${codigo}`).find('input').check()
})

Cypress.Commands.add('pagarComCartaoNoCheckout', (ultimosDigitos: string, valor?: number) => {
  cy.getBySel(`checkout-cartao-${ultimosDigitos}`).within(() => {
    cy.getBySel('checkout-cartao-selecionar').check()
    if (valor === undefined) {
      cy.getBySel('checkout-cartao-restante').click()
    } else {
      cy.getBySel('checkout-cartao-valor').clear().type(valor.toFixed(2))
    }
  })
})

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      tokenAdminViaApi(): Chainable<string>
      tokenClienteViaApi(email: string): Chainable<string>
      criarProdutoViaApi(opcoes: ProdutoTesteOpcoes): Chainable<ProdutoTeste>
      criarCartaoViaApi(clienteId: string, opcoes: CartaoTesteOpcoes): Chainable<{ id: string; ultimosDigitos: string }>
      carregarCupomNaBase(clienteId: string, tipo: 'TROCA' | 'PROMOCIONAL', valor: number): Chainable<CupomTeste>
      loginComoCliente(email: string): Chainable<void>
      adicionarAoCarrinhoPelaTela(produto: ProdutoTeste, quantidade?: number): Chainable<void>
      irParaCheckout(): Chainable<void>
      selecionarEnderecoNoCheckout(enderecoId: string): Chainable<void>
      selecionarCupomNoCheckout(codigo: string): Chainable<void>
      pagarComCartaoNoCheckout(ultimosDigitos: string, valor?: number): Chainable<void>
    }
  }
}
