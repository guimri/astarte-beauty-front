/* Comandos customizados usados pelos testes de Cliente.
   criarClienteViaApi/excluirClienteViaApi falam direto com o backend (arrange/cleanup),
   enquanto as ações sob teste em cada spec acontecem sempre pela interface. */

export type EnderecoApiPayload = {
  nomeEndereco: string
  tipos: string[]
  tipoResidencia: string
  tipoLogradouro: string
  logradouro: string
  numero: string
  bairro: string
  cep: string
  cidade: string
  estado: string
  pais: string
  observacoes?: string
}

export type ClienteApiPayload = {
  genero: string
  nome: string
  dataNascimento: string
  cpf: string
  telefone: { tipo: string; ddd: string; numero: string }
  email: string
  senha: string
  confirmacaoSenha: string
  enderecos: EnderecoApiPayload[]
}

function clienteValidoPadrao(sufixo: string): ClienteApiPayload {
  return {
    genero: 'Feminino',
    nome: `Cliente Teste ${sufixo}`,
    dataNascimento: '1998-04-12',
    cpf: `1${sufixo}`.slice(-11),
    telefone: { tipo: 'Celular', ddd: '11', numero: '987654321' },
    email: `cliente.${sufixo}@teste.com`,
    senha: 'SenhaForte@123',
    confirmacaoSenha: 'SenhaForte@123',
    enderecos: [
      {
        nomeEndereco: 'Casa',
        tipos: ['ENTREGA', 'COBRANCA'],
        tipoResidencia: 'Apartamento',
        tipoLogradouro: 'Rua',
        logradouro: 'Rua das Flores',
        numero: '123',
        bairro: 'Centro',
        cep: '08710-000',
        cidade: 'Mogi das Cruzes',
        estado: 'SP',
        pais: 'Brasil',
      },
    ],
  }
}

Cypress.Commands.add('getBySel', (seletor: string, opcoes?: Partial<Cypress.Timeoutable>) => {
  return cy.get(`[data-cy="${seletor}"]`, opcoes)
})

Cypress.Commands.add('login', (email: string, senha: string) => {
  // a sessão fica salva na aba (F5 não desloga): cada login começa sem a sessão anterior
  cy.clearAllSessionStorage()
  cy.visit('/entrar')
  cy.getBySel('login-email').type(email)
  cy.getBySel('login-senha').type(senha)
  cy.getBySel('login-submit').click()
})

Cypress.Commands.add('loginComoAdmin', () => {
  cy.login('admin@astarte.com', 'Admin@2026')

  cy.getBySel('header-admin-link').click()
})

Cypress.Commands.add('irParaListaDeClientes', () => {
  cy.getBySel('admin-nav-clientes').click()
})

Cypress.Commands.add('irParaDetalheDoCliente', (id: string) => {
  cy.irParaListaDeClientes()
  cy.getBySel(`admin-cliente-link-${id}`).click()
})

Cypress.Commands.add('criarClienteViaApi', (overrides: Partial<ClienteApiPayload> = {}) => {
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 1000)}`
  const payload = { ...clienteValidoPadrao(sufixo), ...overrides }

  return cy.request('POST', `${Cypress.expose('apiUrl')}/api/clientes`, payload).then((response) => response.body)
})

Cypress.Commands.add('excluirClienteViaApi', (id: string) => {
  cy.request({
    method: 'DELETE',
    url: `${Cypress.expose('apiUrl')}/api/clientes/${id}`,
    failOnStatusCode: false,
  })
})

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      getBySel(seletor: string, opcoes?: Partial<Timeoutable>): Chainable<JQuery<HTMLElement>>
      login(email: string, senha: string): Chainable<void>
      loginComoAdmin(): Chainable<void>
      irParaListaDeClientes(): Chainable<void>
      irParaDetalheDoCliente(id: string): Chainable<void>
      criarClienteViaApi(overrides?: Partial<ClienteApiPayload>): Chainable<Record<string, unknown> & { id: string; email: string }>
      excluirClienteViaApi(id: string): Chainable<void>
    }
  }
}

export {}