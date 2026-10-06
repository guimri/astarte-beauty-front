import { defineConfig } from 'cypress'
import { Client } from 'pg'
import { randomUUID } from 'node:crypto'

/* Banco do docker-compose do backend. Usado só para carregar cupons de troca e
   promocionais antes dos testes de compra: a geração de cupons está fora do
   escopo desta fase, e a entrega permite que eles sejam carregados na base. */
const DB = {
  host: 'localhost',
  port: 5432,
  user: 'astarte',
  password: 'astarte',
  database: 'astarte_beauty',
}

type CupomNaBase = { clienteId: string; tipo: 'TROCA' | 'PROMOCIONAL'; valor: number; codigo: string }

export default defineConfig({
  projectId: '5ciajg',
  e2e: {
    baseUrl: 'http://localhost:5173',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    viewportWidth: 1280,
    viewportHeight: 800,
    /* as telas esperam respostas da API; 10 s dá folga para a primeira
       requisição logo após o navegador do Cypress subir */
    defaultCommandTimeout: 10000,
    expose: {
      apiUrl: 'http://localhost:8080',
    },
    setupNodeEvents(on) {
      on('task', {
        async inserirCupom({ clienteId, tipo, valor, codigo }: CupomNaBase) {
          const client = new Client(DB)
          await client.connect()
          try {
            const id = randomUUID()
            await client.query(
              `insert into cupons (id, customer_id, tipo, codigo, valor, usado, data_geracao, validade)
               values ($1, $2, $3, $4, $5, false, now(), now() + interval '90 days')`,
              [id, clienteId, tipo, codigo, valor]
            )
            return { id, codigo, tipo, valor }
          } finally {
            await client.end()
          }
        },
      })
    },
  },
})
