/// <reference types="cypress" />

import type { ProdutoTeste } from '../../support/vendas'
import type { ParametrosSistema } from '../../support/posvenda'

/* Bloqueio dos itens do carrinho e mudanças de disponibilidade.
   RN0044 - itens ficam bloqueados por um prazo parametrizável, contado do último
            item incluído; o cliente é avisado alguns minutos antes de expirar
   RN0045 - ao expirar, os itens são retirados do carrinho e desbloqueados
   RNF0042 - itens retirados continuam listados para serem adicionados novamente
   RN0032 - mudanças de estoque desde a adição são aplicadas e notificadas

   A passagem do tempo é simulada recuando o horário de inclusão dos itens na
   base; a mudança de estoque físico é simulada como um ajuste de inventário. */

/* as notificações são relidas da API a cada 15 s */
const ESPERA_NOTIFICACAO = { timeout: 20000 }

/* sai e volta para o carrinho: a API reavalia o bloqueio e o estoque ao listar */
function reabrirCarrinho() {
  cy.getBySel('header-nav-produtos').click()
  cy.getBySel('header-carrinho').click()
}

describe('Pós-venda - Bloqueio e expiração do carrinho', () => {
  let produto: ProdutoTeste
  let parametros: ParametrosSistema

  beforeEach(() => {
    cy.consultarParametrosViaApi().then((atuais) => (parametros = atuais))
    cy.criarProdutoViaApi({ custo: 25, estoque: 5 }).then((criado) => (produto = criado))
  })

  it('RN0044 - mostra o prazo de bloqueio e avisa o cliente antes de expirar', () => {
    cy.criarClienteViaApi().then((cliente) => {
      const { prazoBloqueioCarrinhoMinutos: prazo, avisoAntesExpiracaoMinutos: aviso } = parametros

      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(produto, 2)
      cy.getBySel('header-carrinho').click()
      cy.getBySel('carrinho-expira').should('have.text', `Itens reservados por mais ${prazo} minuto(s)`)

      // passa o tempo até entrar na janela de aviso
      cy.envelhecerCarrinho(cliente.id, prazo - aviso + 1)
      reabrirCarrinho()
      cy.getBySel('carrinho-expira').should(($el) => {
        expect(Number($el.text().match(/\d+/)![0])).to.be.at.most(aviso)
      })

      cy.getBySel('header-notificacoes').click()
      cy.getBySel('notificacoes-painel', ESPERA_NOTIFICACAO).should('contain.text', 'Seu carrinho expira em breve')

      // os itens continuam reservados até o fim do prazo
      cy.getBySel(`carrinho-item-${produto.id}`).should('be.visible')
      cy.consultarProdutoViaApi(produto.id).its('disponivel').should('eq', 3)
    })
  })

  it('RN0045/RNF0042 - ao expirar, retira e desbloqueia os itens, que podem ser adicionados novamente', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(produto, 2)
      cy.consultarProdutoViaApi(produto.id).its('disponivel').should('eq', 3)

      cy.envelhecerCarrinho(cliente.id, parametros.prazoBloqueioCarrinhoMinutos + 1)
      cy.getBySel('header-carrinho').click()

      // RNF0042 - o item sai do carrinho, mas continua listado como retirado
      cy.getBySel(`carrinho-item-${produto.id}`).should('not.exist')
      cy.getBySel(`carrinho-removido-${produto.id}`)
        .should('contain.text', produto.nome)
        .and('contain.text', '2 un.')
        .and('contain.text', 'prazo de reserva expirado')
      cy.getBySel('carrinho-finalizar').should('be.disabled')
      cy.getBySel('carrinho-compra-bloqueada').should('be.visible')

      // RN0045 - as unidades foram desbloqueadas
      cy.consultarProdutoViaApi(produto.id).its('disponivel').should('eq', 5)

      cy.getBySel('header-notificacoes').click()
      cy.getBySel('notificacoes-painel', ESPERA_NOTIFICACAO).should('contain.text', 'Reserva do carrinho expirada')
      cy.getBySel('header-notificacoes').click()

      // adicionar novamente reserva as unidades e libera a compra
      cy.getBySel(`carrinho-removido-${produto.id}`).find('[data-cy="carrinho-readicionar"]').click()
      cy.getBySel('feedback-sucesso').should('have.text', `2 unidade(s) de ${produto.nome} adicionada(s) novamente ao carrinho.`)
      cy.getBySel(`carrinho-item-${produto.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '2')
      cy.getBySel('carrinho-removidos').should('not.exist')
      cy.getBySel('carrinho-finalizar').should('be.enabled')
      cy.getBySel('carrinho-expira').should(
        'have.text',
        `Itens reservados por mais ${parametros.prazoBloqueioCarrinhoMinutos} minuto(s)`
      )
      cy.consultarProdutoViaApi(produto.id).its('disponivel').should('eq', 3)
    })
  })

  it('RNF0042 - a lista de itens retirados pode ser dispensada', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(produto, 1)

      cy.envelhecerCarrinho(cliente.id, parametros.prazoBloqueioCarrinhoMinutos + 1)
      cy.getBySel('header-carrinho').click()
      cy.getBySel(`carrinho-removido-${produto.id}`).should('be.visible')

      cy.getBySel('carrinho-dispensar').click()
      cy.getBySel('carrinho-removidos').should('not.exist')
      cy.getBySel('carrinho-vazio').should('be.visible')
    })
  })

  it('RN0032 - ajusta a quantidade e retira o item quando o estoque muda depois da adição', () => {
    cy.criarClienteViaApi().then((cliente) => {
      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(produto, 3)

      // o estoque físico cai para 2: a quantidade do carrinho é ajustada
      cy.definirEstoque(produto.id, 2)
      cy.getBySel('header-carrinho').click()
      cy.getBySel('carrinho-avisos').should(
        'contain.text',
        `A quantidade de ${produto.nome} foi ajustada para 2 unidade(s) por mudança no estoque.`
      )
      cy.getBySel(`carrinho-item-${produto.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '2')
      cy.getBySel(`carrinho-removido-${produto.id}`).should('contain.text', 'quantidade reduzida pelo estoque')
      // ajuste por estoque não bloqueia a compra das unidades que restaram
      cy.getBySel('carrinho-finalizar').should('be.enabled')

      // o produto fica sem estoque: o item sai do carrinho
      cy.definirEstoque(produto.id, 0)
      reabrirCarrinho()
      cy.getBySel('carrinho-avisos').should('contain.text', `${produto.nome} ficou indisponível e foi removido do carrinho.`)
      cy.getBySel(`carrinho-item-${produto.id}`).should('not.exist')
      cy.getBySel('carrinho-removidos').should('contain.text', 'ficou indisponível no estoque')
      cy.getBySel('carrinho-finalizar').should('be.disabled')

      cy.getBySel('header-notificacoes').click()
      cy.getBySel('notificacoes-painel', ESPERA_NOTIFICACAO).should('contain.text', 'Disponibilidade alterada')
    })
  })

  it('RN0032 - mudança de estoque durante o checkout impede a conclusão até o carrinho ser revisto', () => {
    cy.criarClienteViaApi().then((cliente) => {
      const endereco = (cliente.enderecos as { id: string }[])[0]
      cy.criarCartaoViaApi(cliente.id, { numero: '4111111111111111', preferencial: true })

      cy.loginComoCliente(cliente.email)
      cy.adicionarAoCarrinhoPelaTela(produto, 2)
      cy.irParaCheckout()
      cy.selecionarEnderecoNoCheckout(endereco.id)
      cy.pagarComCartaoNoCheckout('1111')

      cy.definirEstoque(produto.id, 1)
      cy.getBySel('checkout-concluir').click()
      cy.getBySel('feedback-erro').should(
        'have.text',
        `A quantidade de ${produto.nome} foi ajustada para 1 unidade(s) por mudança no estoque. Revise o carrinho antes de concluir a compra.`
      )

      cy.getBySel('header-carrinho').click()
      cy.getBySel(`carrinho-item-${produto.id}`).find('[data-cy="carrinho-quantidade"]').should('have.text', '1')
    })
  })

  describe('parâmetro do prazo de bloqueio', () => {
    afterEach(() => {
      cy.alterarParametrosViaApi(parametros) // devolve o prazo original
    })

    it('RN0044 - o prazo de bloqueio é definido pelo administrador', () => {
      const novoPrazo = parametros.prazoBloqueioCarrinhoMinutos + 15

      cy.loginComoAdmin()
      cy.getBySel('admin-nav-parametros').click()
      cy.getBySel('param-prazo-bloqueio').should('have.value', String(parametros.prazoBloqueioCarrinhoMinutos))
      cy.getBySel('param-prazo-bloqueio').type(`{selectall}${novoPrazo}`)
      cy.getBySel('param-salvar').click()
      cy.getBySel('feedback-sucesso').should('be.visible')

      cy.criarClienteViaApi().then((cliente) => {
        cy.loginComoCliente(cliente.email)
        cy.adicionarAoCarrinhoPelaTela(produto, 1)
        cy.getBySel('header-carrinho').click()
        cy.getBySel('carrinho-expira').should('have.text', `Itens reservados por mais ${novoPrazo} minuto(s)`)
      })
    })
  })
})
