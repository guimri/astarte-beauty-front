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

/* clientes criados pelo script da massa da análise (scripts/massaAnaliseVendas.mjs) */
const MASSA_EMAILS = '%@massa.astarte.com'

type CupomNaBase ={ clienteId: string; tipo: 'TROCA' | 'PROMOCIONAL'; valor: number; codigo: string }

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

        /* RF0055 - massa da análise de vendas (npm run massa:analise): quantos
           clientes da massa existem na base, para o teste conferir a pré-condição */
        async contarClientesDaMassa() {
          const client = new Client(DB)
          await client.connect()
          try {
            const { rows } = await client.query(`select count(*)::int as n from customers where email like $1`, [MASSA_EMAILS])
            return rows[0].n
          } finally {
            await client.end()
          }
        },

        /* compras da massa com status diferente de ENTREGUE (não entram no gráfico):
           valor de cada uma por categoria e mês da compra */
        async comprasDaMassaForaDoGrafico() {
          const client = new Client(DB)
          await client.connect()
          try {
            const { rows } = await client.query(
              `select o.id as "pedidoId", o.numero_pedido as numero, o.status, cu.email,
                      to_char(o.data_criacao, 'YYYY-MM') as mes, c.categoria,
                      sum(i.preco_unitario * i.quantidade)::float as valor
                 from orders o
                 join customers cu on cu.id = o.customer_id
                 join order_items i on i.order_id = o.id
                 join order_item_categorias c on c.order_item_id = i.id
                where cu.email like $1 and o.status <> 'ENTREGUE'
                group by 1, 2, 3, 4, 5, 6
                order by 5, 6`,
              [MASSA_EMAILS]
            )
            return rows
          } finally {
            await client.end()
          }
        },

        /* devolve ao status APROVADA a compra da massa que o cenário 6 do teste
           despacha e entrega (tira do histórico o despacho e a entrega), para
           que cada execução comece do mesmo ponto */
        async voltarCompraDaMassaParaAprovada({ email, data }: { email: string; data: string }) {
          const client = new Client(DB)
          await client.connect()
          try {
            const { rows } = await client.query(
              `select o.id, o.numero_pedido as numero from orders o join customers cu on cu.id = o.customer_id
                where cu.email = $1 and o.data_criacao = $2::timestamp`,
              [email, data]
            )
            if (rows.length !== 1) {
              throw new Error(`Compra da massa de ${email} em ${data} não encontrada.`)
            }
            await client.query(
              `delete from order_historico_status where order_id = $1 and status in ('EM_TRANSPORTE', 'ENTREGUE')`,
              [rows[0].id]
            )
            await client.query(`update orders set status = 'APROVADA' where id = $1`, [rows[0].id])
            return { pedidoId: rows[0].id, numero: rows[0].numero }
          } finally {
            await client.end()
          }
        },

        /* RF0055 - oráculo do teste: soma, direto na base, as vendas de cada
           categoria por mês da compra (preço × quantidade dos itens, sem frete).
           Por padrão só as ENTREGUE, que são as que o gráfico mostra. */
        async somarVendasEntregues({
          inicio,
          fim,
          categorias,
          status = ['ENTREGUE'],
        }: {
          inicio: string
          fim: string
          categorias: string[]
          status?: string[]
        }) {
          const client = new Client(DB)
          await client.connect()
          try {
            const { rows } = await client.query(
              `select to_char(o.data_criacao, 'YYYY-MM') as mes, c.categoria, sum(i.preco_unitario * i.quantidade)::float as total
                 from orders o
                 join order_items i on i.order_id = o.id
                 join order_item_categorias c on c.order_item_id = i.id
                where o.status = any($4)
                  and o.data_criacao >= $1::date and o.data_criacao < ($2::date + 1)
                  and c.categoria = any($3)
                group by 1, 2`,
              [inicio, fim, categorias, status]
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

        /* RNF0044-IA - produtos criados pelos testes não fazem parte do catálogo
           real: ao fim de cada spec são inativados, para o chatbot e o modelo de
           recomendação considerarem só os produtos da loja */
        async inativarProdutosDeTeste() {
          const client = new Client(DB)
          await client.connect()
          try {
            const { rowCount } = await client.query(
              `update products
                  set ativo = false, operacao = 'INATIVACAO', categoria = 'FORA DE LINHA', automatico = false,
                      data = now(), justificativa = 'Produto criado pelos testes automatizados'
                where ativo and descricao = 'Produto criado pelos testes automatizados.'`
            )
            return rowCount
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
