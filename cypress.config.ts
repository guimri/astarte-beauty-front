import { defineConfig } from 'cypress'
import { Client } from 'pg'
import { randomUUID } from 'node:crypto'

/* Banco do docker-compose do backend. Usado só no arrange dos testes: carregar
   cupons promocionais (permitido na entrega) e simular a passagem do tempo no
   carrinho e mudanças de estoque físico. */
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

        /* RN0044 / RN0045 - simula a passagem do tempo no carrinho: recua a data
           de inclusão dos itens. O recuo é relativo ao valor gravado porque o
           relógio do container do Postgres (UTC) difere do horário da aplicação. */
        async envelhecerCarrinho({ clienteId, minutos }: { clienteId: string; minutos: number }) {
          const client = new Client(DB)
          await client.connect()
          try {
            await client.query(
              `update cart_items set adicionado_em = adicionado_em - make_interval(mins => $2) where customer_id = $1`,
              [clienteId, minutos]
            )
            return null
          } finally {
            await client.end()
          }
        },

        /* RF0055 - distribui as vendas de teste em meses passados: muda a data
           da compra para um instante fixo (horário local, como a aplicação grava) */
        async datarPedido({ pedidoId, data }: { pedidoId: string; data: string }) {
          const client = new Client(DB)
          await client.connect()
          try {
            await client.query('update orders set data_criacao = $2::timestamp where id = $1', [pedidoId, data])
            return null
          } finally {
            await client.end()
          }
        },

        /* RF0055 - oráculo do teste: soma, direto na base, as vendas ENTREGUE de cada
           categoria por mês da compra (preço × quantidade dos itens, sem frete) */
        async somarVendasEntregues({ inicio, fim, categorias }: { inicio: string; fim: string; categorias: string[] }) {
          const client = new Client(DB)
          await client.connect()
          try {
            const { rows } = await client.query(
              `select to_char(o.data_criacao, 'YYYY-MM') as mes, c.categoria, sum(i.preco_unitario * i.quantidade)::float as total
                 from orders o
                 join order_items i on i.order_id = o.id
                 join order_item_categorias c on c.order_item_id = i.id
                where o.status = 'ENTREGUE'
                  and o.data_criacao >= $1::date and o.data_criacao < ($2::date + 1)
                  and c.categoria = any($3)
                group by 1, 2`,
              [inicio, fim, categorias]
            )
            const totais: Record<string, number> = {}
            rows.forEach((r: { mes: string; categoria: string; total: number }) => {
              totais[`${r.categoria}|${r.mes}`] = r.total
            })
            return totais
          } finally {
            await client.end()
          }
        },

        /* RN0032 - simula uma mudança no estoque físico do produto (ajuste de
           inventário) depois de o cliente ter colocado o item no carrinho */
        async definirEstoque({ produtoId, estoque }: { produtoId: string; estoque: number }) {
          const client = new Client(DB)
          await client.connect()
          try {
            await client.query('update products set estoque = $2 where id = $1', [produtoId, estoque])
            return null
          } finally {
            await client.end()
          }
        },
      })
    },
  },
})
