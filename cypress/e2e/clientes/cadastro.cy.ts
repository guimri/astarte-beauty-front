/// <reference types="cypress" />

/* RF0021 - cadastrar cliente
   RN0021/RN0022 - endereço de cobrança e de entrega obrigatórios
   RN0026 - dados obrigatórios do cadastro + e-mail único
   RNF0031 - senha forte
   RNF0032 - confirmação de senha */

function preencherDadosBasicos(sufixo: string) {
  cy.getBySel('register-nome').type(`Cliente Cadastro ${sufixo}`)
  cy.getBySel('register-genero').select('Feminino')
  cy.getBySel('register-data-nascimento').type('1998-04-12')
  cy.getBySel('register-cpf').type(`1${Date.now()}`.slice(0, 11))
  cy.getBySel('register-tipo-telefone').select('Celular')
  cy.getBySel('register-ddd').type('11')
  cy.getBySel('register-numero-telefone').type('987654321')
  cy.getBySel('register-email').type(`cadastro.${sufixo}@teste.com`)
}

function preencherEndereco() {
  cy.getBySel('endereco-nome').type('Casa')
  cy.getBySel('endereco-tipo-residencia').select('Apartamento')
  cy.getBySel('endereco-tipo-logradouro').select('Rua')
  cy.getBySel('endereco-logradouro').type('Rua das Flores')
  cy.getBySel('endereco-numero').type('123')
  cy.getBySel('endereco-bairro').type('Centro')
  cy.getBySel('endereco-cep').type('08710000')
  cy.getBySel('endereco-cidade').type('Mogi das Cruzes')
  cy.getBySel('endereco-estado').type('SP')
  cy.getBySel('endereco-pais').type('Brasil')
}

describe('Cliente - Cadastro', () => {
  beforeEach(() => {
    cy.visit('/cadastrar')
  })

  it('RF0021 - cadastra um cliente com dados válidos e leva para o login', () => {
    const sufixo = `${Date.now()}`
    preencherDadosBasicos(sufixo)
    preencherEndereco()
    cy.getBySel('register-senha').type('SenhaForte@123')
    cy.getBySel('register-confirmacao-senha').type('SenhaForte@123')

    cy.getBySel('register-submit').click()

    cy.location('pathname').should('eq', '/entrar')
  })

  it('RNF0031 - rejeita senha fraca', () => {
    const sufixo = `${Date.now()}`
    preencherDadosBasicos(sufixo)
    preencherEndereco()
    cy.getBySel('register-senha').type('123')
    cy.getBySel('register-confirmacao-senha').type('123')

    cy.getBySel('register-submit').click()

    cy.getBySel('feedback-erro').should('contain.text', 'caracteres')
    cy.location('pathname').should('eq', '/cadastrar')
  })

  it('RNF0032 - rejeita confirmação de senha diferente da senha', () => {
    const sufixo = `${Date.now()}`
    preencherDadosBasicos(sufixo)
    preencherEndereco()
    cy.getBySel('register-senha').type('SenhaForte@123')
    cy.getBySel('register-confirmacao-senha').type('SenhaDiferente@123')

    cy.getBySel('register-submit').click()

    cy.getBySel('feedback-erro').should('contain.text', 'confirmação')
  })

  it('RN0021 - exige ao menos um endereço de cobrança', () => {
    const sufixo = `${Date.now()}`
    preencherDadosBasicos(sufixo)
    preencherEndereco()
    cy.getBySel('endereco-tipo-cobranca').uncheck()
    cy.getBySel('register-senha').type('SenhaForte@123')
    cy.getBySel('register-confirmacao-senha').type('SenhaForte@123')

    cy.getBySel('register-submit').click()

    cy.getBySel('feedback-erro').should('contain.text', 'cobrança')
  })

  it('RN0022 - exige ao menos um endereço de entrega', () => {
    const sufixo = `${Date.now()}`
    preencherDadosBasicos(sufixo)
    preencherEndereco()
    cy.getBySel('endereco-tipo-entrega').uncheck()
    cy.getBySel('register-senha').type('SenhaForte@123')
    cy.getBySel('register-confirmacao-senha').type('SenhaForte@123')

    cy.getBySel('register-submit').click()

    cy.getBySel('feedback-erro').should('contain.text', 'entrega')
  })

  it('RN0026 - impede cadastro com e-mail já utilizado', () => {
    cy.criarClienteViaApi().then((clienteExistente) => {
      const sufixo = `${Date.now()}`
      preencherDadosBasicos(sufixo)
      cy.getBySel('register-email').clear().type(clienteExistente.email)
      preencherEndereco()
      cy.getBySel('register-senha').type('SenhaForte@123')
      cy.getBySel('register-confirmacao-senha').type('SenhaForte@123')

      cy.getBySel('register-submit').click()

      cy.getBySel('feedback-erro').should('contain.text', 'e-mail')
      cy.excluirClienteViaApi(clienteExistente.id)
    })
  })
})