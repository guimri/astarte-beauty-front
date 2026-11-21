import './commands'
import './vendas'
import './posvenda'
import './analise'

const COMMAND_DELAY_MS = 400

for (const comando of ['visit', 'click', 'trigger', 'type', 'clear', 'reload', 'select', 'check', 'uncheck']) {
  Cypress.Commands.overwrite(comando as keyof Cypress.Chainable, (originalFn, ...args) => {
    const resultado = originalFn(...args)

    return new Cypress.Promise((resolve) => {
      setTimeout(() => resolve(resultado), COMMAND_DELAY_MS)
    })
  })
}
/* RNF0044-IA - ao fim de cada spec, os produtos criados pelos testes são
   inativados (não entram nas recomendações do chatbot) */
after(() => {
  cy.task('inativarProdutosDeTeste', null, { log: false })
})
