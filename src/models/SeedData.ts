/* Carga inicial mockada (equivalente ao "script de implantação" do RNF0013):
   tabelas de domínio em DomainData.ts e, aqui, os registros de demonstração
   necessários para exercitar todos os fluxos do DRS sem back-end. */

import type { Address, Cupom, Customer, Order, Product, StockEntry } from './types'
import { GRUPOS_PRECIFICACAO } from './DomainData'
import { calculateSalePrice } from './PricingModel'
import { hashPassword } from './SecurityModel'

type ProductSeed = {
  id: string
  codigo: string
  nome: string
  marca: string
  categorias: string[]
  tipoProduto: string
  fabricante: string
  descricao: string
  volume: string
  indicacaoUso: string
  dimensoes: { altura: number; largura: number; profundidade: number; peso: number }
  grupoPrecificacaoId: string
  codigoBarras: string
  custo: number
  estoque: number
}

const PRODUTOS_SEED: ProductSeed[] = [
  {
    id: 'p-1',
    codigo: 'PRD-0001',
    nome: 'Batom Matte Ritual',
    marca: 'Astarte',
    categorias: ['Maquiagem'],
    tipoProduto: 'Batom',
    fabricante: 'Astarte Cosméticos Ltda.',
    descricao: 'Batom matte de longa duração com manteiga de karité e acabamento aveludado.',
    volume: '3,5 g',
    indicacaoUso: 'Uso diário',
    dimensoes: { altura: 9.5, largura: 2.2, profundidade: 2.2, peso: 45 },
    grupoPrecificacaoId: 'gp-1',
    codigoBarras: '7890000000011',
    custo: 18.5,
    estoque: 120,
  },
  {
    id: 'p-2',
    codigo: 'PRD-0002',
    nome: 'Base Líquida Segunda Pele',
    marca: 'Astarte Pro',
    categorias: ['Maquiagem'],
    tipoProduto: 'Base',
    fabricante: 'Astarte Cosméticos Ltda.',
    descricao: 'Base de cobertura média a alta, com ácido hialurônico e FPS 20.',
    volume: '30 ml',
    indicacaoUso: 'Pele mista',
    dimensoes: { altura: 11.0, largura: 3.4, profundidade: 3.4, peso: 120 },
    grupoPrecificacaoId: 'gp-2',
    codigoBarras: '7890000000028',
    custo: 28.0,
    estoque: 80,
  },
  {
    id: 'p-3',
    codigo: 'PRD-0003',
    nome: 'Máscara de Cílios Volume Noturno',
    marca: 'Nocturne',
    categorias: ['Maquiagem'],
    tipoProduto: 'Máscara',
    fabricante: 'Nocturne Beauty S.A.',
    descricao: 'Máscara de cílios com efeito volume intenso e fórmula à prova d’água.',
    volume: '10 ml',
    indicacaoUso: 'Uso noturno',
    dimensoes: { altura: 12.0, largura: 2.6, profundidade: 2.6, peso: 60 },
    grupoPrecificacaoId: 'gp-1',
    codigoBarras: '7890000000035',
    custo: 22.0,
    estoque: 65,
  },
  {
    id: 'p-4',
    codigo: 'PRD-0004',
    nome: 'Protetor Solar Facial FPS 60',
    marca: 'Lumiére',
    categorias: ['Skincare'],
    tipoProduto: 'Protetor Solar',
    fabricante: 'Lumiére Dermocosméticos',
    descricao: 'Protetor solar facial com toque seco, cor universal e proteção UVA/UVB.',
    volume: '50 g',
    indicacaoUso: 'Pele oleosa',
    dimensoes: { altura: 13.5, largura: 5.0, profundidade: 3.0, peso: 95 },
    grupoPrecificacaoId: 'gp-2',
    codigoBarras: '7890000000042',
    custo: 31.5,
    estoque: 95,
  },
  {
    id: 'p-5',
    codigo: 'PRD-0005',
    nome: 'Sérum Vitamina C 15%',
    marca: 'Lumiére',
    categorias: ['Skincare'],
    tipoProduto: 'Sérum',
    fabricante: 'Lumiére Dermocosméticos',
    descricao: 'Sérum antioxidante com vitamina C estabilizada e ácido ferúlico.',
    volume: '30 ml',
    indicacaoUso: 'Pele sensível',
    dimensoes: { altura: 10.0, largura: 3.8, profundidade: 3.8, peso: 85 },
    grupoPrecificacaoId: 'gp-2',
    codigoBarras: '7890000000059',
    custo: 44.0,
    estoque: 48,
  },
  {
    id: 'p-6',
    codigo: 'PRD-0006',
    nome: 'Hidratante Facial Calêndula',
    marca: 'Verdant',
    categorias: ['Skincare', 'Corpo e Banho'],
    tipoProduto: 'Hidratante',
    fabricante: 'Verdant Naturais Ltda.',
    descricao: 'Hidratante facial vegano com calêndula e pantenol, textura gel-creme.',
    volume: '60 g',
    indicacaoUso: 'Pele seca',
    dimensoes: { altura: 7.5, largura: 6.0, profundidade: 6.0, peso: 110 },
    grupoPrecificacaoId: 'gp-1',
    codigoBarras: '7890000000066',
    custo: 26.0,
    estoque: 70,
  },
  {
    id: 'p-7',
    codigo: 'PRD-0007',
    nome: 'Shampoo Reconstrutor Cachos',
    marca: 'Verdant',
    categorias: ['Haircare'],
    tipoProduto: 'Shampoo',
    fabricante: 'Verdant Naturais Ltda.',
    descricao: 'Shampoo sem sulfatos para cabelos cacheados, com óleo de babaçu.',
    volume: '250 ml',
    indicacaoUso: 'Cabelos cacheados',
    dimensoes: { altura: 19.0, largura: 6.5, profundidade: 4.0, peso: 290 },
    grupoPrecificacaoId: 'gp-1',
    codigoBarras: '7890000000073',
    custo: 24.0,
    estoque: 88,
  },
  {
    id: 'p-8',
    codigo: 'PRD-0008',
    nome: 'Condicionador Brilho Espelhado',
    marca: 'Verdant',
    categorias: ['Haircare'],
    tipoProduto: 'Condicionador',
    fabricante: 'Verdant Naturais Ltda.',
    descricao: 'Condicionador de selagem para cabelos lisos, com proteínas do arroz.',
    volume: '250 ml',
    indicacaoUso: 'Cabelos lisos',
    dimensoes: { altura: 19.0, largura: 6.5, profundidade: 4.0, peso: 295 },
    grupoPrecificacaoId: 'gp-1',
    codigoBarras: '7890000000080',
    custo: 25.0,
    estoque: 76,
  },
  {
    id: 'p-9',
    codigo: 'PRD-0009',
    nome: 'Eau de Parfum Astarte Noir',
    marca: 'Nocturne',
    categorias: ['Perfumes'],
    tipoProduto: 'Perfume',
    fabricante: 'Nocturne Beauty S.A.',
    descricao: 'Perfume amadeirado oriental com notas de baunilha, âmbar e patchouli.',
    volume: '75 ml',
    indicacaoUso: 'Uso noturno',
    dimensoes: { altura: 14.0, largura: 7.0, profundidade: 4.5, peso: 420 },
    grupoPrecificacaoId: 'gp-3',
    codigoBarras: '7890000000097',
    custo: 96.0,
    estoque: 32,
  },
  {
    id: 'p-10',
    codigo: 'PRD-0010',
    nome: 'Óleo Corporal Flor de Sal',
    marca: 'Astarte',
    categorias: ['Corpo e Banho'],
    tipoProduto: 'Óleo Corporal',
    fabricante: 'Astarte Cosméticos Ltda.',
    descricao: 'Óleo corporal de rápida absorção com semente de uva e vitamina E.',
    volume: '120 ml',
    indicacaoUso: 'Uso diário',
    dimensoes: { altura: 16.0, largura: 5.5, profundidade: 5.5, peso: 210 },
    grupoPrecificacaoId: 'gp-1',
    codigoBarras: '7890000000103',
    custo: 29.0,
    estoque: 54,
  },
  {
    id: 'p-11',
    codigo: 'PRD-0011',
    nome: 'Gloss Labial Edição Antiga',
    marca: 'Astarte',
    categorias: ['Maquiagem'],
    tipoProduto: 'Batom',
    fabricante: 'Astarte Cosméticos Ltda.',
    descricao: 'Gloss labial de coleção encerrada, sem reposição prevista.',
    volume: '5 ml',
    indicacaoUso: 'Uso diário',
    dimensoes: { altura: 9.0, largura: 2.0, profundidade: 2.0, peso: 30 },
    grupoPrecificacaoId: 'gp-4',
    codigoBarras: '7890000000110',
    custo: 9.0,
    estoque: 0,
  },
]

export function buildSeedProducts(): Product[] {
  return PRODUTOS_SEED.map((seed) => ({
    ...seed,
    preco: calculateSalePrice(seed.custo, seed.grupoPrecificacaoId),
    reservado: 0,
    ativo: true,
  }))
}

function endereco(
  id: string,
  nomeEndereco: string,
  tipos: Address['tipos'],
  dados: Partial<Address>
): Address {
  return {
    id,
    nomeEndereco,
    tipos,
    tipoResidencia: 'Apartamento',
    tipoLogradouro: 'Rua',
    logradouro: 'das Acácias',
    numero: '120',
    bairro: 'Jardim Paulista',
    cep: '01415000',
    cidade: 'São Paulo',
    estado: 'SP',
    pais: 'Brasil',
    ...dados,
  }
}

function cupomSeed(customerId: string, codigo: string, valor: number, tipo: Cupom['tipo']): Cupom {
  const validade = new Date()
  validade.setFullYear(validade.getFullYear() + 1)

  return {
    id: `cup-${codigo}`,
    customerId,
    tipo,
    codigo,
    valor,
    usado: false,
    dataGeracao: new Date().toISOString(),
    validade: validade.toISOString(),
  }
}

export const DEMO_CUSTOMER_ID = 'c-1'

export function buildSeedCustomers(): Customer[] {
  return [
    {
      id: DEMO_CUSTOMER_ID,
      codigo: 'CLI-0001',
      perfil: 'CLIENTE',
      nome: 'Helena Duarte',
      genero: 'Feminino',
      dataNascimento: '1996-04-12',
      cpf: '123.456.789-09',
      telefone: { tipo: 'Celular', ddd: '11', numero: '98888-1020' },
      email: 'helena@astarte.com',
      senhaHash: hashPassword('Helena@2026'),
      ativo: true,
      ranking: 0,
      enderecos: [
        endereco('end-1', 'Casa', ['ENTREGA', 'COBRANCA'], {}),
        endereco('end-2', 'Trabalho', ['ENTREGA'], {
          tipoResidencia: 'Comercial',
          tipoLogradouro: 'Avenida',
          logradouro: 'Paulista',
          numero: '1500',
          bairro: 'Bela Vista',
          cep: '01310200',
        }),
      ],
      cartoes: [
        {
          id: 'card-1',
          numero: '4111111111111111',
          nomeTitular: 'HELENA DUARTE',
          bandeira: 'Visa',
          cvv: '123',
          validade: '12/2029',
          preferencial: true,
        },
        {
          id: 'card-2',
          numero: '5555444433332222',
          nomeTitular: 'HELENA DUARTE',
          bandeira: 'Mastercard',
          cvv: '456',
          validade: '08/2028',
          preferencial: false,
        },
      ],
      cupons: [
        cupomSeed(DEMO_CUSTOMER_ID, 'BEMVINDA10', 30, 'PROMOCIONAL'),
        cupomSeed(DEMO_CUSTOMER_ID, 'TROCA-A1B2C3', 45, 'TROCA'),
      ],
    },
    {
      id: 'c-2',
      codigo: 'CLI-0002',
      perfil: 'CLIENTE',
      nome: 'Rafael Moreira',
      genero: 'Masculino',
      dataNascimento: '1990-09-30',
      cpf: '987.654.321-00',
      telefone: { tipo: 'Celular', ddd: '21', numero: '97777-3040' },
      email: 'rafael@astarte.com',
      senhaHash: hashPassword('Rafael@2026'),
      ativo: true,
      ranking: 0,
      enderecos: [
        endereco('end-3', 'Casa', ['ENTREGA', 'COBRANCA'], {
          tipoResidencia: 'Casa',
          logradouro: 'Visconde de Pirajá',
          numero: '45',
          bairro: 'Ipanema',
          cep: '22410003',
          cidade: 'Rio de Janeiro',
          estado: 'RJ',
        }),
      ],
      cartoes: [
        {
          id: 'card-3',
          numero: '6062825624233792',
          nomeTitular: 'RAFAEL MOREIRA',
          bandeira: 'Elo',
          cvv: '789',
          validade: '05/2030',
          preferencial: true,
        },
      ],
      cupons: [],
    },
    {
      id: 'c-admin',
      codigo: 'CLI-0003',
      perfil: 'ADMINISTRADOR',
      nome: 'Administração Astarte',
      genero: 'Prefiro não informar',
      dataNascimento: '1985-01-01',
      cpf: '111.222.333-44',
      telefone: { tipo: 'Comercial', ddd: '11', numero: '3030-1000' },
      email: 'admin@astarte.com',
      senhaHash: hashPassword('Admin@2026'),
      ativo: true,
      ranking: 0,
      enderecos: [endereco('end-4', 'Sede', ['ENTREGA', 'COBRANCA'], {})],
      cartoes: [],
      cupons: [],
    },
    {
      id: 'c-gerente',
      codigo: 'CLI-0004',
      perfil: 'GERENTE',
      nome: 'Marina Prado',
      genero: 'Feminino',
      dataNascimento: '1982-06-21',
      cpf: '555.666.777-88',
      telefone: { tipo: 'Comercial', ddd: '11', numero: '3030-1001' },
      email: 'gerente@astarte.com',
      senhaHash: hashPassword('Gerente@2026'),
      ativo: true,
      ranking: 0,
      enderecos: [endereco('end-5', 'Sede', ['ENTREGA', 'COBRANCA'], {})],
      cartoes: [],
      cupons: [],
    },
  ]
}

type OrderSeed = {
  mesesAtras: number
  dia: number
  customerId: string
  status: Order['status']
  itens: { productId: string; quantidade: number }[]
  frete: number
}

const PEDIDOS_SEED: OrderSeed[] = [
  { mesesAtras: 7, dia: 8, customerId: 'c-1', status: 'ENTREGUE', itens: [{ productId: 'p-1', quantidade: 2 }, { productId: 'p-4', quantidade: 1 }], frete: 15.4 },
  { mesesAtras: 6, dia: 14, customerId: 'c-2', status: 'ENTREGUE', itens: [{ productId: 'p-7', quantidade: 2 }, { productId: 'p-8', quantidade: 1 }], frete: 21.9 },
  { mesesAtras: 5, dia: 3, customerId: 'c-1', status: 'ENTREGUE', itens: [{ productId: 'p-9', quantidade: 1 }], frete: 0 },
  { mesesAtras: 5, dia: 22, customerId: 'c-2', status: 'ENTREGUE', itens: [{ productId: 'p-5', quantidade: 1 }, { productId: 'p-6', quantidade: 2 }], frete: 19.9 },
  { mesesAtras: 4, dia: 11, customerId: 'c-1', status: 'ENTREGUE', itens: [{ productId: 'p-2', quantidade: 1 }, { productId: 'p-3', quantidade: 2 }], frete: 14.2 },
  { mesesAtras: 3, dia: 19, customerId: 'c-2', status: 'ENTREGUE', itens: [{ productId: 'p-10', quantidade: 3 }], frete: 18.5 },
  { mesesAtras: 2, dia: 6, customerId: 'c-1', status: 'ENTREGUE', itens: [{ productId: 'p-4', quantidade: 2 }, { productId: 'p-5', quantidade: 1 }], frete: 16.8 },
  { mesesAtras: 2, dia: 26, customerId: 'c-2', status: 'ENTREGUE', itens: [{ productId: 'p-1', quantidade: 3 }], frete: 13.9 },
  { mesesAtras: 1, dia: 9, customerId: 'c-1', status: 'ENTREGUE', itens: [{ productId: 'p-7', quantidade: 1 }, { productId: 'p-9', quantidade: 1 }], frete: 0 },
  { mesesAtras: 1, dia: 24, customerId: 'c-2', status: 'EM TRANSPORTE', itens: [{ productId: 'p-6', quantidade: 2 }], frete: 20.4 },
  { mesesAtras: 0, dia: 4, customerId: 'c-1', status: 'APROVADA', itens: [{ productId: 'p-3', quantidade: 1 }, { productId: 'p-10', quantidade: 1 }], frete: 17.2 },
]

function dataDoPedido(mesesAtras: number, dia: number): string {
  const data = new Date()
  data.setDate(1)
  data.setMonth(data.getMonth() - mesesAtras)
  const ultimoDia = new Date(data.getFullYear(), data.getMonth() + 1, 0).getDate()
  data.setDate(Math.min(dia, ultimoDia))
  data.setHours(10, 30, 0, 0)
  return data.toISOString()
}

export function buildSeedOrders(products: Product[], customers: Customer[]): Order[] {
  return PEDIDOS_SEED.map((seed, index) => {
    const cliente = customers.find((customer) => customer.id === seed.customerId)!
    const enderecoEntrega =
      cliente.enderecos.find((item) => item.tipos.includes('ENTREGA')) ?? cliente.enderecos[0]

    const itens = seed.itens.map((item) => {
      const product = products.find((p) => p.id === item.productId)!
      return {
        productId: product.id,
        nome: product.nome,
        marca: product.marca,
        categorias: [...product.categorias],
        precoUnitario: product.preco,
        quantidade: item.quantidade,
        quantidadeTrocada: 0,
      }
    })

    const subtotal = Number(
      itens.reduce((soma, item) => soma + item.precoUnitario * item.quantidade, 0).toFixed(2)
    )
    const total = Number((subtotal + seed.frete).toFixed(2))
    const data = dataDoPedido(seed.mesesAtras, seed.dia)
    const cartaoPreferencial = cliente.cartoes.find((card) => card.preferencial) ?? cliente.cartoes[0]

    return {
      id: `o-${index + 1}`,
      numero: `PED-${String(index + 1).padStart(5, '0')}`,
      customerId: seed.customerId,
      itens,
      enderecoEntrega,
      subtotal,
      frete: seed.frete,
      total,
      pagamento: {
        cupons: [],
        cartoes: cartaoPreferencial
          ? [
              {
                cartaoId: cartaoPreferencial.id,
                bandeira: cartaoPreferencial.bandeira,
                final: cartaoPreferencial.numero.slice(-4),
                valor: total,
              },
            ]
          : [],
        autorizacao: {
          aprovado: true,
          mensagem: 'Pagamento autorizado pela operadora de cartão de crédito.',
          data,
        },
      },
      status: seed.status,
      dataCriacao: data,
      historico: [
        { status: 'EM PROCESSAMENTO' as Order['status'], data, responsavel: 'Cliente' },
        { status: 'APROVADA' as Order['status'], data, responsavel: 'Operadora' },
        ...(seed.status === 'EM TRANSPORTE' || seed.status === 'ENTREGUE'
          ? [{ status: 'EM TRANSPORTE' as Order['status'], data, responsavel: 'Administração Astarte' }]
          : []),
        ...(seed.status === 'ENTREGUE'
          ? [{ status: 'ENTREGUE' as Order['status'], data, responsavel: 'Administração Astarte' }]
          : []),
      ],
    }
  })
}

/* Entradas em estoque que originaram o saldo inicial (RN0050) */
export function buildSeedStockEntries(products: Product[]): StockEntry[] {
  const data = new Date()
  data.setMonth(data.getMonth() - 8)
  const dataEntrada = data.toISOString().slice(0, 10)

  return products
    .filter((product) => product.estoque > 0)
    .map((product) => ({
      id: `se-${product.id}`,
      productId: product.id,
      quantidade: product.estoque,
      valorCusto: product.custo,
      fornecedorId: 'f-1',
      dataEntrada,
      origem: 'COMPRA' as const,
    }))
}

export const GRUPOS_DISPONIVEIS = GRUPOS_PRECIFICACAO
