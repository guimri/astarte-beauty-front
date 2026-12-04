/* Massa de dados do chatbot de recomendação (RNF0044-IA).

   Pré-requisito: a massa da análise de vendas (npm run massa:analise), que
   cadastra os 10 produtos usados aqui.

   O que o script faz:
   1. completa a descrição e a indicação de uso dos 10 produtos da massa (o
      chatbot responde dúvidas a partir desses dados);
   2. inativa os produtos criados pelos testes automatizados, para que só os
      produtos reais da loja sejam recomendados;
   3. cadastra clientes com históricos de compras distintos (compras pelo fluxo
      real: carrinho, finalização, aprovação, despacho e entrega) e com as
      preferências marcadas na Minha Conta;
   4. conversa com o chatbot como cada cliente (chamadas reais ao Gemini) e
      avalia as respostas como úteis ou não úteis, gerando o feedback;
   5. mostra a versão do modelo de recomendação, que o backend retreina sozinho
      a cada avaliação e quando entram dados novos.

   Uso (banco e backend no ar, com a variável GEMINI_API_KEY configurada):
       npm run massa:chatbot
   Rodar de novo não duplica clientes nem compras: refaz os passos 1, 2 e 5 e
   acrescenta aos clientes já cadastrados as preferências de perfil que faltarem.
   Todas as preferências possíveis aparecem em ao menos um cliente, para o
   modelo aprender cada uma (cliente novo recebe sugestão pela preferência). */

import pg from 'pg'

const API = process.env.API_URL ?? 'http://localhost:8080'
const DB = { host: 'localhost', port: 5432, user: 'astarte', password: 'astarte', database: process.env.DB_NAME ?? 'astarte_beauty' }
const ADMIN = { email: 'admin@astarte.com', senha: 'Admin@2026' }
const SENHA_CLIENTES = 'SenhaForte@123'
const CARTAO = '4111111111111111'
const DOMINIO = '@clientes.astarte.com'

/* ---------- 1. dados completos dos produtos da massa ---------- */
const PRODUTOS = {
  'Sérum Facial Vitamina C': {
    uso: 'Pele oleosa',
    descricao: 'Sérum leve com 10% de vitamina C e niacinamida. Uniformiza o tom, ilumina e ajuda a controlar a ' +
      'oleosidade. Textura aquosa, de rápida absorção e sem óleo. Aplicar 3 a 4 gotas pela manhã, antes do ' +
      'hidratante e do protetor solar.',
  },
  'Hidratante Facial FPS 30': {
    uso: 'Uso diário',
    descricao: 'Hidratante facial com FPS 30 e ácido hialurônico. Hidrata e protege do sol no mesmo passo. Toque ' +
      'seco, indicado para todos os tipos de pele. Aplicar pela manhã e reaplicar a cada 2 horas de exposição ao sol.',
  },
  'Batom Matte Rosé': {
    uso: 'Uso diário',
    descricao: 'Batom de acabamento matte na cor rosé (nude rosado), com alta pigmentação e manteiga de karité, ' +
      'que evita o ressecamento dos lábios. Duração de até 8 horas. Fácil de combinar com maquiagens leves.',
  },
  'Base Líquida Natural': {
    uso: 'Pele mista',
    descricao: 'Base líquida de cobertura média e acabamento natural, com controle de brilho por até 12 horas. ' +
      'Não obstrui os poros. Disponível em tom médio. Aplicar com esponja úmida ou pincel após o hidratante.',
  },
  'Eau de Parfum Noir': {
    uso: 'Uso noturno',
    descricao: 'Perfume amadeirado e oriental, com notas de saída de pimenta rosa, coração de baunilha e fundo de ' +
      'âmbar e sândalo. Alta fixação (8 a 10 horas). Ideal para a noite e ocasiões especiais. Unissex.',
  },
  'Body Splash Flor de Lótus': {
    uso: 'Uso diário',
    descricao: 'Body splash floral e refrescante com flor de lótus e notas cítricas. Fragrância leve para usar a ' +
      'qualquer hora do dia, após o banho. Fixação de 2 a 3 horas; pode ser reaplicado.',
  },
  'Máscara Capilar Reconstrutora': {
    uso: 'Cabelos cacheados',
    descricao: 'Máscara de tratamento com queratina vegetal e óleo de coco. Reconstrói fios danificados, define ' +
      'cachos e reduz o frizz. Usar 1 a 2 vezes por semana, deixando agir por 10 minutos após o shampoo.',
  },
  'Óleo Capilar de Argan': {
    uso: 'Cabelos lisos',
    descricao: 'Óleo capilar de argan puro. Dá brilho, controla o frizz e protege do calor do secador e da chapinha. ' +
      'Aplicar poucas gotas nas pontas, com os fios úmidos ou secos.',
  },
  'Óleo Corporal de Amêndoas': {
    uso: 'Pele seca',
    descricao: 'Óleo corporal de amêndoas doces com vitamina E. Hidratação intensa para pele seca e prevenção de ' +
      'estrias. Aplicar após o banho, com a pele ainda úmida.',
  },
  'Sabonete Líquido Lavanda': {
    uso: 'Pele sensível',
    descricao: 'Sabonete líquido corporal com óleo essencial de lavanda e pH equilibrado. Limpa sem ressecar e tem ' +
      'aroma relaxante. Fórmula suave, indicada para pele sensível.',
  },
}

/* ---------- 3. clientes com históricos distintos ----------
   Camila e Lucas são as clientes de demonstração (cenários 2 e 3); os demais
   dão ao modelo padrões de compra parecidos com os delas (filtragem colaborativa). */
const CLIENTES = [
  {
    nome: 'Camila Rocha', genero: 'Feminino', email: 'camila.rocha', nascimento: '1996-03-14', base: '714602358',
    preferencias: ['Skincare', 'Maquiagem', 'Pele oleosa'],
    compras: [
      { data: '2026-06-12 10:10:00', itens: { 'Sérum Facial Vitamina C': 1, 'Base Líquida Natural': 1 } },
      { data: '2026-08-03 18:20:00', itens: { 'Batom Matte Rosé': 2, 'Hidratante Facial FPS 30': 1 } },
      { data: '2026-10-08 14:45:00', itens: { 'Sérum Facial Vitamina C': 1 } },
    ],
    perguntas: ['Oi! O que você me recomenda?', 'Tenho pele oleosa, qual produto me ajuda a controlar o brilho?',
      'Quero um perfume para usar à noite', 'Qual a diferença entre o sérum e o hidratante?'],
  },
  {
    nome: 'Lucas Ferreira', genero: 'Masculino', email: 'lucas.ferreira', nascimento: '1993-09-02', base: '258913647',
    preferencias: ['Haircare', 'Perfumes', 'Cabelos cacheados', 'Uso noturno'],
    compras: [
      { data: '2026-06-20 09:30:00', itens: { 'Máscara Capilar Reconstrutora': 1, 'Eau de Parfum Noir': 1 } },
      { data: '2026-08-15 20:05:00', itens: { 'Óleo Capilar de Argan': 1 } },
      { data: '2026-10-11 11:40:00', itens: { 'Máscara Capilar Reconstrutora': 1, 'Body Splash Flor de Lótus': 1 } },
    ],
    perguntas: ['E aí, o que você indica pra mim?', 'Meu cabelo cacheado está com muito frizz, o que uso?',
      'Me indica uma maquiagem para o dia a dia', 'Esse perfume Noir fixa bem?'],
  },
  {
    nome: 'Juliana Prado', genero: 'Feminino', email: 'juliana.prado', nascimento: '1990-12-21', base: '903417265',
    preferencias: ['Corpo e Banho', 'Pele seca', 'Pele sensível'],
    compras: [
      { data: '2026-07-04 16:00:00', itens: { 'Óleo Corporal de Amêndoas': 1, 'Sabonete Líquido Lavanda': 2 } },
      { data: '2026-09-18 10:25:00', itens: { 'Óleo Corporal de Amêndoas': 1, 'Hidratante Facial FPS 30': 1 } },
    ],
    perguntas: ['Quais produtos vocês têm para pele seca?', 'Me recomenda alguma coisa?'],
  },
  {
    nome: 'Marina Costa', genero: 'Feminino', email: 'marina.costa', nascimento: '1999-05-30', base: '462873195',
    preferencias: ['Maquiagem', 'Skincare', 'Pele mista', 'Uso diário'],
    compras: [
      { data: '2026-07-22 13:15:00', itens: { 'Base Líquida Natural': 1, 'Batom Matte Rosé': 1 } },
      { data: '2026-09-27 19:50:00', itens: { 'Sérum Facial Vitamina C': 1, 'Batom Matte Rosé': 1 } },
    ],
    perguntas: ['O que combina com a base que eu comprei?', 'Tem algo para cabelo liso?'],
  },
  {
    nome: 'Pedro Almeida', genero: 'Masculino', email: 'pedro.almeida', nascimento: '1988-01-17', base: '587201934',
    preferencias: ['Perfumes', 'Uso noturno', 'Cabelos lisos'],
    compras: [
      { data: '2026-06-28 21:10:00', itens: { 'Eau de Parfum Noir': 1 } },
      { data: '2026-09-09 08:40:00', itens: { 'Body Splash Flor de Lótus': 1, 'Óleo Capilar de Argan': 1 } },
    ],
    perguntas: ['Quero um presente de até 200 reais', 'Me sugere um perfume?'],
  },
  {
    nome: 'Ana Ribeiro', genero: 'Feminino', email: 'ana.ribeiro', nascimento: '1994-07-08', base: '135790246',
    preferencias: ['Haircare', 'Skincare', 'Cabelos cacheados'],
    compras: [
      { data: '2026-07-10 12:00:00', itens: { 'Máscara Capilar Reconstrutora': 1, 'Sérum Facial Vitamina C': 1 } },
      { data: '2026-10-02 17:30:00', itens: { 'Óleo Capilar de Argan': 1, 'Máscara Capilar Reconstrutora': 1 } },
    ],
    perguntas: ['O que você recomenda para os meus cachos?', 'Tem algum batom?'],
  },
]

/* ---------- utilitários ---------- */
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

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
    const erro = new Error(`${metodo} ${caminho} -> ${resposta.status}: ${texto}`)
    erro.status = resposta.status
    throw erro
  }
  return texto ? JSON.parse(texto) : null
}

const login = (email, senha) => chamar('POST', '/api/auth/login', { body: { email, senha } }).then((r) => r.token)

/* ---------- etapas ---------- */
async function completarProdutos(db) {
  for (const [nome, dados] of Object.entries(PRODUTOS)) {
    const { rowCount } = await db.query(
      `update products set descricao = $2, indicacao_uso = $3 where nome = $1 and descricao not like 'Produto criado%'`,
      [nome, dados.descricao, dados.uso]
    )
    if (rowCount === 0) {
      throw new Error(`Produto "${nome}" não encontrado. Rode antes "npm run massa:analise".`)
    }
  }
  console.log('  descrição e indicação de uso dos 10 produtos atualizadas')
}

/* produtos dos testes automatizados: descrição padrão do Cypress e os de verificação manual */
async function inativarProdutosDeTeste(db) {
  const { rowCount } = await db.query(
    `update products
        set ativo = false, operacao = 'INATIVACAO', categoria = 'FORA DE LINHA', automatico = false, data = now(),
            justificativa = 'Produto criado pelos testes automatizados'
      where ativo and (descricao = 'Produto criado pelos testes automatizados.' or nome like 'Smoke PV%' or nome in ('Serum A', 'Serum B'))`
  )
  console.log(`  ${rowCount} produto(s) de teste inativado(s)`)
}

async function criarCliente(c) {
  const cliente = await chamar('POST', '/api/clientes', {
    body: {
      genero: c.genero, nome: c.nome, dataNascimento: c.nascimento, cpf: cpfValido(c.base),
      telefone: { tipo: 'Celular', ddd: '11', numero: '97' + c.base.slice(0, 7) },
      email: c.email + DOMINIO, senha: SENHA_CLIENTES, confirmacaoSenha: SENHA_CLIENTES,
      enderecos: [{
        nomeEndereco: 'Casa', tipos: ['ENTREGA', 'COBRANCA'], tipoResidencia: 'Casa', tipoLogradouro: 'Avenida',
        logradouro: 'Avenida dos Ipês', numero: '480', bairro: 'Jardim Santista', cep: '08730-000',
        cidade: 'Mogi das Cruzes', estado: 'SP', pais: 'Brasil',
      }],
    },
  })
  const token = await login(c.email + DOMINIO, SENHA_CLIENTES)
  const cartao = await chamar('POST', `/api/clientes/${cliente.id}/cartoes`, {
    token,
    body: { numero: CARTAO, nomeTitular: c.nome.toUpperCase(), bandeira: 'Visa', cvv: '123', validade: '12/2031', preferencial: true },
  })
  // preferências marcadas na aba Preferências da Minha Conta
  await chamar('PUT', `/api/clientes/${cliente.id}/preferencias`, { token, body: { preferencias: c.preferencias } })
  return { ...cliente, token, cartao, dados: c }
}

async function comprar(cliente, itens, produtos, tokenAdmin, db, data) {
  const base = `/api/clientes/${cliente.id}`
  const enderecoId = cliente.enderecos[0].id
  for (const [nome, quantidade] of Object.entries(itens)) {
    await chamar('POST', `${base}/carrinho/itens`, { token: cliente.token, body: { productId: produtos[nome].id, quantidade } })
  }
  const frete = await chamar('GET', `${base}/frete?enderecoId=${enderecoId}`, { token: cliente.token })
  const subtotal = Object.entries(itens).reduce((s, [nome, q]) => s + Number(produtos[nome].preco) * q, 0)
  const total = Math.round((subtotal + Number(frete.valor)) * 100) / 100
  const pedido = await chamar('POST', `${base}/pedidos`, {
    token: cliente.token,
    body: { enderecoId, cupomIds: [], alocacoesCartao: [{ cartaoId: cliente.cartao.id, valor: total }] },
  })
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const atual = await chamar('GET', `${base}/pedidos/${pedido.id}`, { token: cliente.token })
    if (atual.status === 'APROVADA') break
    if (atual.status === 'REPROVADA') throw new Error(`Pedido ${pedido.numero} reprovado.`)
    await espera(1500)
  }
  await chamar('PATCH', `/api/admin/pedidos/${pedido.id}/despacho`, { token: tokenAdmin })
  await chamar('PATCH', `/api/admin/pedidos/${pedido.id}/entrega`, { token: tokenAdmin })
  // a compra é registrada no mês desejado (como na massa da análise)
  await db.query(
    `with alvo as (select data_criacao as original from orders where id = $1)
     update order_historico_status h
        set data = $2::timestamp + (h.data - alvo.original)
                 + case h.status when 'EM_TRANSPORTE' then interval '1 day' when 'ENTREGUE' then interval '4 days' else interval '0' end
       from alvo where h.order_id = $1`,
    [pedido.id, data]
  )
  await db.query(
    `update orders set data = case when data is null then null else $2::timestamp + (data - data_criacao) end,
                       data_criacao = $2::timestamp where id = $1`,
    [pedido.id, data]
  )
  return pedido
}

/* RNF0044-IA item 3 - feedback: útil quando os produtos sugeridos são das
   categorias de interesse do cliente, não útil quando não são */
async function conversarEAvaliar(cliente, categoriasPorProduto) {
  const historico = []
  for (const pergunta of cliente.dados.perguntas) {
    let resposta
    for (let tentativa = 1; ; tentativa++) {
      try {
        resposta = await chamar('POST', '/api/chat/mensagens', { token: cliente.token, body: { mensagem: pergunta, historico } })
        break
      } catch (erro) {
        if (tentativa >= 4) throw erro
        await espera(8000 * tentativa) // limite por minuto do plano gratuito
      }
    }
    historico.push({ autor: 'cliente', texto: pergunta }, { autor: 'assistente', texto: resposta.resposta })
    const interesse = new Set(cliente.dados.preferencias)
    const util = resposta.produtos.length === 0 || resposta.produtos.some((p) => p.categorias.some((c) => interesse.has(c)))
    await chamar('PATCH', `/api/chat/interacoes/${resposta.interacaoId}/avaliacao`, { token: cliente.token, body: { util } })
    const nomes = resposta.produtos.map((p) => p.nome).join(', ') || 'sem produtos'
    console.log(`    "${pergunta}" -> ${nomes} [${util ? 'útil' : 'não útil'}]`)
    await espera(4000)
  }
}

/* clientes já cadastrados: acrescenta as preferências de perfil que faltarem
   (mantém as que o cliente marcou ou o chatbot anotou) */
async function completarPreferencias() {
  for (const c of CLIENTES) {
    const email = c.email + DOMINIO
    const token = await login(email, SENHA_CLIENTES)
    const { rows } = await db.query('select id from customers where email = $1', [email])
    const atuais = await chamar('GET', `/api/clientes/${rows[0].id}/preferencias`, { token })
    const faltando = c.preferencias.filter((p) => !atuais.preferencias.includes(p))
    if (faltando.length > 0) {
      await chamar('PUT', `/api/clientes/${rows[0].id}/preferencias`, {
        token,
        body: { preferencias: [...atuais.preferencias, ...faltando] },
      })
      console.log(`  ${c.nome}: preferências acrescentadas ${faltando.join(', ')}`)
    }
  }
}

/* ---------- execução ---------- */
const db = new pg.Client(DB)
await db.connect()
try {
  console.log('Preparando o catálogo...')
  await completarProdutos(db)
  await inativarProdutosDeTeste(db)

  const tokenAdmin = await login(ADMIN.email, ADMIN.senha)
  const { rows } = await db.query(`select count(*)::int as n from customers where email like $1`, ['%' + DOMINIO])
  if (rows[0].n > 0) {
    console.log('Os clientes do chatbot já estão na base; compras e avaliações não foram refeitas.')
    await completarPreferencias()
  } else {
    const catalogo = await chamar('GET', '/api/produtos')
    const produtos = Object.fromEntries(catalogo.filter((p) => PRODUTOS[p.nome] && p.ativo !== false).map((p) => [p.nome, p]))
    const categoriasPorProduto = Object.fromEntries(Object.values(produtos).map((p) => [p.id, p.categorias]))

    console.log('Cadastrando clientes, preferências e compras...')
    const clientes = []
    for (const c of CLIENTES) {
      const cliente = await criarCliente(c)
      for (const compra of c.compras) {
        await comprar(cliente, compra.itens, produtos, tokenAdmin, db, compra.data)
      }
      console.log(`  ${c.nome} <${c.email}${DOMINIO}>: ${c.compras.length} compras, preferências ${c.preferencias.join(', ')}`)
      clientes.push(cliente)
    }

    console.log('Conversando com o chatbot e avaliando as respostas (Gemini)...')
    for (const cliente of clientes) {
      console.log(`  ${cliente.dados.nome}`)
      await conversarEAvaliar(cliente, categoriasPorProduto)
    }
  }

  /* o backend retreina o modelo sozinho depois de cada avaliação e a cada
     verificação de dados novos (60 s); aqui só mostramos a última versão */
  await new Promise((r) => setTimeout(r, 5000))
  const { rows: ultimos } = await db.query(
    `select versao, motivo, clientes, produtos, itens_vendidos, feedbacks_uteis, feedbacks_nao_uteis, acuracia
       from modelos_recomendacao order by versao desc limit 1`)
  if (ultimos.length) {
    const m = ultimos[0]
    console.log(`Modelo de recomendação treinado: versão ${m.versao} (${m.motivo}), ${m.clientes} clientes, ` +
      `${m.produtos} produtos, ${m.itens_vendidos} itens vendidos, ${m.feedbacks_uteis} avaliações úteis e ` +
      `${m.feedbacks_nao_uteis} não úteis; AUC ${(Number(m.acuracia) * 100).toFixed(1)}%`)
  } else {
    console.log('O modelo de recomendação será treinado pelo backend na próxima verificação (até 60 s).')
  }
} finally {
  await db.end()
}
