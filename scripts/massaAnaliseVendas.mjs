/* Massa de dados para a análise gráfica de vendas (RF0055 a RF0057).

   Pedido do professor: ter vendas de novembro de 2025 em diante, para ele
   consultar o gráfico com os períodos que quiser.

   As vendas são criadas pelo fluxo real da loja (cadastro de produto e entrada
   em estoque, carrinho, finalização da compra, aprovação pela operadora
   simulada, despacho e entrega). Depois, a linha do tempo de cada pedido
   (data da compra, aprovação e histórico de status) é deslocada para o mês
   desejado.

   Uso (banco e backend no ar):  npm run massa:analise
   O script não duplica a massa: se as clientes da massa já existirem, ele só
   mostra o resumo do que está na base. */

import pg from 'pg'

const API = process.env.API_URL ?? 'http://localhost:8080'
const DB = { host: 'localhost', port: 5432, user: 'astarte', password: 'astarte', database: process.env.DB_NAME ?? 'astarte_beauty' }
const ADMIN = { email: 'admin@astarte.com', senha: 'Admin@2026' }
const SENHA_CLIENTES = 'SenhaForte@123'
const CARTAO_APROVADO = '4111111111111111'
const CARTAO_RECUSADO = '4000000000000002' // RN0038 - a operadora simulada recusa o final 0002

/* ---------- catálogo da massa (preço de venda = custo + 60%, grupo "Linha Essencial") ---------- */
const PRODUTOS = [
  { chave: 'serum', nome: 'Sérum Facial Vitamina C', categoria: 'Skincare', tipo: 'Sérum', volume: '30 ml', custo: 50 },
  { chave: 'hidratante', nome: 'Hidratante Facial FPS 30', categoria: 'Skincare', tipo: 'Hidratante', volume: '50 ml', custo: 35 },
  { chave: 'batom', nome: 'Batom Matte Rosé', categoria: 'Maquiagem', tipo: 'Batom', volume: '3,5 g', custo: 25 },
  { chave: 'base', nome: 'Base Líquida Natural', categoria: 'Maquiagem', tipo: 'Base', volume: '30 ml', custo: 45 },
  { chave: 'parfum', nome: 'Eau de Parfum Noir', categoria: 'Perfumes', tipo: 'Perfume', volume: '100 ml', custo: 120 },
  { chave: 'splash', nome: 'Body Splash Flor de Lótus', categoria: 'Perfumes', tipo: 'Body Splash', volume: '200 ml', custo: 30 },
  { chave: 'mascara', nome: 'Máscara Capilar Reconstrutora', categoria: 'Haircare', tipo: 'Máscara', volume: '250 g', custo: 30 },
  { chave: 'argan', nome: 'Óleo Capilar de Argan', categoria: 'Haircare', tipo: 'Óleo', volume: '60 ml', custo: 40 },
  { chave: 'oleoCorpo', nome: 'Óleo Corporal de Amêndoas', categoria: 'Corpo e Banho', tipo: 'Óleo', volume: '200 ml', custo: 28 },
  { chave: 'sabonete', nome: 'Sabonete Líquido Lavanda', categoria: 'Corpo e Banho', tipo: 'Sabonete', volume: '250 ml', custo: 15 },
]

/* ---------- unidades vendidas (ENTREGUE) por mês: nov/2025 a nov/2026 ----------
   Sazonalidade: Natal (dez), carnaval (fev), Dia das Mães (mai), Namorados (jun).
   Os zeros mostram meses sem venda da categoria (RN0073). */
const MESES = ['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05',
  '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
const UNIDADES = {
  serum:      [2, 3, 2, 2, 3, 3, 4, 3, 4, 4, 5, 5, 4],
  hidratante: [1, 2, 3, 3, 2, 1, 1, 1, 2, 2, 3, 3, 2],
  batom:      [3, 5, 2, 6, 3, 2, 3, 2, 2, 3, 2, 3, 3],
  base:       [1, 2, 1, 2, 1, 1, 2, 1, 1, 1, 2, 2, 1],
  parfum:     [1, 3, 0, 1, 0, 1, 3, 2, 0, 1, 0, 1, 1],
  splash:     [2, 4, 2, 2, 1, 1, 3, 3, 1, 1, 1, 2, 2],
  mascara:    [1, 2, 3, 3, 2, 1, 1, 1, 1, 1, 2, 1, 1],
  argan:      [0, 1, 2, 2, 1, 1, 0, 1, 1, 0, 1, 1, 1],
  oleoCorpo:  [1, 1, 0, 0, 1, 0, 1, 2, 2, 1, 0, 0, 1],
  sabonete:   [2, 2, 1, 0, 0, 1, 2, 1, 2, 0, 1, 0, 2],
}

/* dia e hora das compras de cada mês (uma por cliente); novembro/2026 só até o dia 16 */
const MOMENTOS = ['05 10:20:00', '14 15:40:00', '23 19:05:00']
const MOMENTOS_MES_ATUAL = ['03 10:20:00', '09 15:40:00', '16 19:05:00']

/* compras em outros status, no mesmo período, que NÃO entram no gráfico */
const FORA_DO_GRAFICO = [
  { cliente: 0, mes: '2026-03', momento: '18 11:00:00', itens: { parfum: 2 }, destino: 'REPROVADA' },
  { cliente: 1, mes: '2026-10', momento: '28 16:30:00', itens: { serum: 3 }, destino: 'APROVADA' },
  { cliente: 2, mes: '2026-11', momento: '18 09:45:00', itens: { batom: 4, splash: 1 }, destino: 'EM_TRANSPORTE' },
]

const CLIENTES = [
  { nome: 'Helena Martins', genero: 'Feminino', email: 'helena.martins@massa.astarte.com', nascimento: '1992-06-18', base: '529982247' },
  { nome: 'Beatriz Souza', genero: 'Feminino', email: 'beatriz.souza@massa.astarte.com', nascimento: '1987-02-03', base: '168995350' },
  { nome: 'Rafael Lima', genero: 'Masculino', email: 'rafael.lima@massa.astarte.com', nascimento: '1995-11-27', base: '390533447' },
]

/* ---------- utilitários ---------- */
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function cpfValido(base9) {
  const d = base9.split('').map(Number)
  for (const pesoInicial of [10, 11]) {
    const soma = d.reduce((s, n, i) => s + n * (pesoInicial - i), 0)
    const resto = (soma * 10) % 11
    d.push(resto === 10 ? 0 : resto)
  }
  return d.join('')
}

async function chamar(metodo, caminho, { token, body } = {}) {
  const resposta = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const texto = await resposta.text()
  if (!resposta.ok) {
    throw new Error(`${metodo} ${caminho} -> ${resposta.status}: ${texto}`)
  }
  return texto ? JSON.parse(texto) : null
}

const login = (email, senha) => chamar('POST', '/api/auth/login', { body: { email, senha } }).then((r) => r.token)

/* ---------- etapas ---------- */
async function criarProdutos(token) {
  const grupos = await chamar('GET', '/api/admin/grupos-precificacao', { token })
  const grupo = grupos.find((g) => g.nome === 'Linha Essencial')
  const fornecedores = await chamar('GET', '/api/admin/fornecedores', { token })
  const sufixo = String(Date.now()).slice(-6)
  const criados = {}

  for (const [indice, p] of PRODUTOS.entries()) {
    const total = UNIDADES[p.chave].reduce((s, n) => s + n, 0)
    const produto = await chamar('POST', '/api/admin/produtos', {
      token,
      body: {
        nome: p.nome,
        marca: 'Astarte',
        categorias: [p.categoria],
        tipoProduto: p.tipo,
        fabricante: 'Astarte Labs',
        descricao: `${p.nome} da linha Astarte.`,
        volume: p.volume,
        indicacaoUso: 'Uso diário',
        dimensoes: { altura: 12, largura: 5, profundidade: 5, peso: 250 },
        grupoPrecificacaoId: grupo.id,
        codigoBarras: `78999${sufixo}${String(indice).padStart(2, '0')}`,
        custo: p.custo,
      },
    })
    // RF0051 - entrada em estoque com folga para a massa e para novas compras
    await chamar('POST', '/api/admin/estoque', {
      token,
      body: {
        produtoId: produto.id,
        quantidade: total + 60,
        valorCusto: p.custo,
        fornecedorId: fornecedores[0].id,
        dataEntrada: new Date().toISOString().slice(0, 10),
      },
    })
    criados[p.chave] = { ...produto, categoria: p.categoria }
    console.log(`  produto ${p.nome} (${p.categoria}) - ${brl(Number(produto.preco))}`)
  }
  return criados
}

async function criarClientes() {
  const clientes = []
  for (const c of CLIENTES) {
    const cliente = await chamar('POST', '/api/clientes', {
      body: {
        genero: c.genero,
        nome: c.nome,
        dataNascimento: c.nascimento,
        cpf: cpfValido(c.base),
        telefone: { tipo: 'Celular', ddd: '11', numero: '98765' + c.base.slice(0, 4) },
        email: c.email,
        senha: SENHA_CLIENTES,
        confirmacaoSenha: SENHA_CLIENTES,
        enderecos: [
          {
            nomeEndereco: 'Casa',
            tipos: ['ENTREGA', 'COBRANCA'],
            tipoResidencia: 'Apartamento',
            tipoLogradouro: 'Rua',
            logradouro: 'Rua das Acácias',
            numero: '250',
            bairro: 'Centro',
            cep: '08710-000',
            cidade: 'Mogi das Cruzes',
            estado: 'SP',
            pais: 'Brasil',
          },
        ],
      },
    })
    const token = await login(c.email, SENHA_CLIENTES)
    const cartao = (numero) =>
      chamar('POST', `/api/clientes/${cliente.id}/cartoes`, {
        token,
        body: {
          numero,
          nomeTitular: c.nome.toUpperCase(),
          bandeira: 'Visa',
          cvv: '123',
          validade: '12/2031',
          preferencial: numero === CARTAO_APROVADO,
        },
      })
    clientes.push({ ...cliente, token, cartaoOk: await cartao(CARTAO_APROVADO), cartaoRecusado: await cartao(CARTAO_RECUSADO) })
    console.log(`  cliente ${c.nome} <${c.email}>`)
  }
  return clientes
}

/* RF0033 a RF0038 - carrinho e finalização com um cartão do cliente */
async function finalizarCompra(cliente, itens, produtos, recusar = false) {
  const base = `/api/clientes/${cliente.id}`
  const enderecoId = cliente.enderecos[0].id
  for (const [chave, quantidade] of Object.entries(itens)) {
    await chamar('POST', `${base}/carrinho/itens`, { token: cliente.token, body: { productId: produtos[chave].id, quantidade } })
  }
  const frete = await chamar('GET', `${base}/frete?enderecoId=${enderecoId}`, { token: cliente.token })
  const subtotal = Object.entries(itens).reduce((s, [chave, q]) => s + Number(produtos[chave].preco) * q, 0)
  const total = Math.round((subtotal + Number(frete.valor)) * 100) / 100
  const cartaoId = (recusar ? cliente.cartaoRecusado : cliente.cartaoOk).id
  return chamar('POST', `${base}/pedidos`, {
    token: cliente.token,
    body: { enderecoId, cupomIds: [], alocacoesCartao: [{ cartaoId, valor: total }] },
  })
}

async function aguardarStatus(cliente, pedidoId, esperados) {
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const pedido = await chamar('GET', `/api/clientes/${cliente.id}/pedidos/${pedidoId}`, { token: cliente.token })
    if (esperados.includes(pedido.status)) {
      return pedido
    }
    await espera(1500)
  }
  throw new Error(`O pedido ${pedidoId} não chegou a ${esperados.join('/')}.`)
}

/* desloca a linha do tempo do pedido para a data desejada: compra no instante
   informado, despacho 1 dia depois e entrega 4 dias depois */
async function datarPedido(db, pedidoId, quando) {
  await db.query(
    `with alvo as (select data_criacao as original, $2::timestamp as novo from orders where id = $1)
     update order_historico_status h
        set data = alvo.novo + (h.data - alvo.original)
                 + case h.status when 'EM_TRANSPORTE' then interval '1 day'
                                 when 'ENTREGUE' then interval '4 days' else interval '0' end
       from alvo where h.order_id = $1`,
    [pedidoId, quando]
  )
  await db.query(
    `update orders set data = case when data is null then null else $2::timestamp + (data - data_criacao) end,
                       data_criacao = $2::timestamp
      where id = $1`,
    [pedidoId, quando]
  )
}

function montarCompras() {
  const compras = []
  MESES.forEach((mes, m) => {
    const momentos = mes === '2026-11' ? MOMENTOS_MES_ATUAL : MOMENTOS
    const porCliente = [{}, {}, {}]
    PRODUTOS.forEach((p, i) => {
      const q = UNIDADES[p.chave][m]
      if (q > 0) {
        porCliente[(i + m) % 3][p.chave] = q
      }
    })
    porCliente.forEach((itens, c) => {
      if (Object.keys(itens).length > 0) {
        compras.push({ cliente: c, quando: `${mes}-${momentos[c]}`, itens, destino: 'ENTREGUE' })
      }
    })
  })
  FORA_DO_GRAFICO.forEach((f) => compras.push({ cliente: f.cliente, quando: `${f.mes}-${f.momento}`, itens: f.itens, destino: f.destino }))
  return compras
}

async function resumo(db) {
  const { rows } = await db.query(
    `select to_char(o.data_criacao, 'YYYY-MM') as mes, c.categoria, sum(i.preco_unitario * i.quantidade)::float as total
       from orders o
       join customers cu on cu.id = o.customer_id
       join order_items i on i.order_id = o.id
       join order_item_categorias c on c.order_item_id = i.id
      where o.status = 'ENTREGUE' and cu.email like '%@massa.astarte.com'
      group by 1, 2 order by 1, 2`
  )
  const categorias = [...new Set(PRODUTOS.map((p) => p.categoria))]
  const tabela = {}
  rows.forEach((r) => {
    tabela[r.mes] ??= {}
    tabela[r.mes][r.categoria] = brl(r.total)
  })
  console.log('\nVendas ENTREGUE da massa por mês (o que o gráfico deve mostrar além das vendas já existentes):')
  console.table(Object.fromEntries(MESES.map((mes) => [mes, Object.fromEntries(categorias.map((c) => [c, tabela[mes]?.[c] ?? brl(0)]))])))
}

/* ---------- execução ---------- */
const db = new pg.Client(DB)
await db.connect()
try {
  const { rows } = await db.query(`select count(*)::int as n from customers where email like '%@massa.astarte.com'`)
  if (rows[0].n > 0) {
    console.log('A massa da análise de vendas já está na base; nada foi criado.')
  } else {
    console.log('Criando a massa da análise de vendas (nov/2025 a nov/2026)...')
    const tokenAdmin = await login(ADMIN.email, ADMIN.senha)
    const produtos = await criarProdutos(tokenAdmin)
    const clientes = await criarClientes()
    const compras = montarCompras()

    for (const [n, compra] of compras.entries()) {
      const cliente = clientes[compra.cliente]
      const pedido = await finalizarCompra(cliente, compra.itens, produtos, compra.destino === 'REPROVADA')
      // RN0037 - a operadora simulada valida o pagamento alguns segundos depois
      const validado = await aguardarStatus(cliente, pedido.id, ['APROVADA', 'REPROVADA'])
      if (['EM_TRANSPORTE', 'ENTREGUE'].includes(compra.destino)) {
        await chamar('PATCH', `/api/admin/pedidos/${pedido.id}/despacho`, { token: tokenAdmin }) // RF0039
      }
      if (compra.destino === 'ENTREGUE') {
        await chamar('PATCH', `/api/admin/pedidos/${pedido.id}/entrega`, { token: tokenAdmin }) // RF0040
      }
      await datarPedido(db, pedido.id, compra.quando)
      console.log(`  [${n + 1}/${compras.length}] ${pedido.numero ?? validado.numero} ${compra.quando.slice(0, 10)} ${compra.destino}`)
    }
  }
  await resumo(db)
} finally {
  await db.end()
}
