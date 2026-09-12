/* Tipos de domínio do Astarte Beauty.
   Refletem a modelagem exigida pelo DRS (RN0011, RN0023, RN0024, RN0026). */

export type Perfil = 'CLIENTE' | 'ADMINISTRADOR' | 'GERENTE'

export type TipoEndereco = 'ENTREGA' | 'COBRANCA'

/* RN0023 - composição do registro de endereços */
export type Address = {
  id: string
  nomeEndereco: string
  tipos: TipoEndereco[]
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

/* RN0024 / RN0025 - composição e bandeira do cartão */
export type CreditCard = {
  id: string
  numero: string
  nomeTitular: string
  bandeira: string
  cvv: string
  validade: string
  preferencial: boolean
}

export type TipoCupom = 'TROCA' | 'PROMOCIONAL'

export type Cupom = {
  id: string
  customerId: string
  tipo: TipoCupom
  codigo: string
  valor: number
  usado: boolean
  dataGeracao: string
  validade: string
}

/* RN0026 - telefone composto por tipo, DDD e número */
export type Telefone = {
  tipo: string
  ddd: string
  numero: string
}

export type Customer = {
  id: string
  codigo: string
  perfil: Perfil
  nome: string
  genero: string
  dataNascimento: string
  cpf: string
  telefone: Telefone
  email: string
  senhaHash: string
  ativo: boolean
  ranking: number
  enderecos: Address[]
  cartoes: CreditCard[]
  cupons: Cupom[]
}

export type Dimensoes = {
  altura: number
  largura: number
  profundidade: number
  peso: number
}

/* RN0015 / RN0016 / RN0017 - motivo de ativação e inativação */
export type MotivoStatus = {
  operacao: 'ATIVACAO' | 'INATIVACAO'
  categoria: string
  justificativa: string
  data: string
  automatico: boolean
}

/* RN0011 - dados obrigatórios do produto */
export type Product = {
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
  dimensoes: Dimensoes
  grupoPrecificacaoId: string
  codigoBarras: string
  custo: number
  preco: number
  estoque: number
  reservado: number
  ativo: boolean
  motivoStatus?: MotivoStatus
  imagem?: string
}

/* RN0013 / RN0014 - grupo de precificação e margem de lucro */
export type GrupoPrecificacao = {
  id: string
  nome: string
  margem: number
}

export type Fornecedor = {
  id: string
  nome: string
}

/* RN0050 - dados obrigatórios da entrada em estoque */
export type StockEntry = {
  id: string
  productId: string
  quantidade: number
  valorCusto: number
  fornecedorId: string
  dataEntrada: string
  origem: 'COMPRA' | 'TROCA'
}

export type CartItem = {
  product: Product
  quantidade: number
  adicionadoEm: string
}

export type MotivoRemocao = 'EXPIRADO' | 'SEM ESTOQUE' | 'ESTOQUE REDUZIDO'

/* RNF0042 - itens retirados do carrinho continuam visíveis */
export type RemovedCartItem = {
  product: Product
  quantidade: number
  motivo: MotivoRemocao
  data: string
}

export type Cart = {
  itens: CartItem[]
  removidos: RemovedCartItem[]
  expiraEm: string | null
  avisoEnviado: boolean
}

/* Status conforme RF0038, RF0039, RF0040, RN0038, RN0039, RN0040, RN0041, RN0042 */
export type OrderStatus =
  | 'EM PROCESSAMENTO'
  | 'APROVADA'
  | 'REPROVADA'
  | 'EM TRANSPORTE'
  | 'ENTREGUE'
  | 'EM TROCA'
  | 'TROCA AUTORIZADA'
  | 'TROCADO'
  | 'CANCELADA'

export type OrderItem = {
  productId: string
  nome: string
  marca: string
  categorias: string[]
  precoUnitario: number
  quantidade: number
  quantidadeTrocada: number
}

export type CupomAplicado = {
  cupomId: string
  codigo: string
  tipo: TipoCupom
  valor: number
}

export type CartaoAplicado = {
  cartaoId: string
  bandeira: string
  final: string
  valor: number
}

/* RN0037 / RN0038 - retorno do processo de validação do pagamento */
export type Autorizacao = {
  aprovado: boolean
  mensagem: string
  data: string
}

export type Pagamento = {
  cupons: CupomAplicado[]
  cartoes: CartaoAplicado[]
  cupomTrocaGeradoId?: string
  autorizacao?: Autorizacao
}

export type HistoricoStatus = {
  status: OrderStatus
  data: string
  responsavel: string
}

export type Order = {
  id: string
  numero: string
  customerId: string
  itens: OrderItem[]
  enderecoEntrega: Address
  subtotal: number
  frete: number
  total: number
  pagamento: Pagamento
  status: OrderStatus
  dataCriacao: string
  historico: HistoricoStatus[]
}

/* RF0041 / RN0041 - pedido de troca (pode ser parcial ou total) */
export type ExchangeStatus = 'EM TROCA' | 'TROCA AUTORIZADA' | 'TROCA NEGADA' | 'TROCADO'

export type ExchangeItem = {
  productId: string
  nome: string
  quantidade: number
  precoUnitario: number
}

export type ExchangeRequest = {
  id: string
  numero: string
  orderId: string
  orderNumero: string
  customerId: string
  itens: ExchangeItem[]
  valor: number
  compraCompleta: boolean
  status: ExchangeStatus
  dataSolicitacao: string
  retornouEstoque?: boolean
  cupomGeradoId?: string
}

/* RN0032 / RN0044 / RN0046 - notificações ao cliente */
export type Notification = {
  id: string
  customerId: string
  titulo: string
  mensagem: string
  data: string
  lida: boolean
}

/* RNF0012 - log de toda operação de escrita */
export type LogEntry = {
  id: string
  data: string
  hora: string
  usuario: string
  entidade: string
  operacao: 'INSERCAO' | 'ALTERACAO'
  descricao: string
  dados: string
}

export type SystemParams = {
  precoMinimoInativacao: number
  prazoBloqueioCarrinhoMinutos: number
  avisoAntesExpiracaoMinutos: number
  valorMinimoPorCartao: number
  periodoAnaliseMinimoMeses: number
  periodoAnaliseMaximoMeses: number
}
