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

  it('RN0026 - impede cadastro com campo obrigatório em branco, na tela e na API', () => {
    const sufixo = `${Date.now()}`
    preencherDadosBasicos(sufixo)
    preencherEndereco()
    cy.getBySel('register-senha').type('SenhaForte@123')
    cy.getBySel('register-confirmacao-senha').type('SenhaForte@123')
    cy.getBySel('register-nome').clear()

    cy.getBySel('register-submit').click()

    // a tela não envia o formulário e aponta o campo pendente
    cy.getBySel('register-nome').then(($nome) => {
      expect(($nome[0] as HTMLInputElement).validity.valueMissing).to.eq(true)
    })
    cy.location('pathname').should('eq', '/cadastrar')

    // a regra também vale no backend: cada campo obrigatório vazio é recusado com mensagem
    const camposObrigatorios: Array<[string, (cliente: Record<string, any>) => void, string]> = [
      ['nome', (c) => (c.nome = ''), 'Nome é obrigatório'],
      ['genero', (c) => (c.genero = ''), 'Gênero é obrigatório'],
      ['dataNascimento', (c) => (c.dataNascimento = null), 'Data de nascimento é obrigatória'],
      ['cpf', (c) => (c.cpf = ''), 'CPF é obrigatório'],
      ['telefone.ddd', (c) => (c.telefone.ddd = ''), 'DDD é obrigatório'],
      ['email', (c) => (c.email = ''), 'E-mail é obrigatório'],
    ]
    camposObrigatorios.forEach(([campo, esvaziar, mensagem]) => {
      const cliente: Record<string, any> = {
        genero: 'Feminino',
        nome: `Cliente Obrigatorio ${sufixo}`,
        dataNascimento: '1998-04-12',
        cpf: `2${sufixo}`.slice(-11),
        telefone: { tipo: 'Celular', ddd: '11', numero: '987654321' },
        email: `obrigatorio.${sufixo}@teste.com`,
        senha: 'SenhaForte@123',
        confirmacaoSenha: 'SenhaForte@123',
        enderecos: [{
          nomeEndereco: 'Casa', tipos: ['ENTREGA', 'COBRANCA'], tipoResidencia: 'Apartamento', tipoLogradouro: 'Rua',
          logradouro: 'Rua das Flores', numero: '123', bairro: 'Centro', cep: '08710-000',
          cidade: 'Mogi das Cruzes', estado: 'SP', pais: 'Brasil',
        }],
      }
      esvaziar(cliente)
      cy.request({ method: 'POST', url: `${Cypress.expose('apiUrl')}/api/clientes`, body: cliente, failOnStatusCode: false })
        .then((resposta) => {
          expect(resposta.status, campo).to.eq(400)
          expect(resposta.body.erro).to.eq(`${campo}: ${mensagem}`)
        })
    })
  })

  it('RF0021 - impede cadastro com e-mail já utilizado', () => {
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