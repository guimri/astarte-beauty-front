export type Address = {
  id: string
  nomeEndereco: string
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

export type CreditCard = {
  id: string
  numero: string
  nomeTitular: string
  validade: string
  cvv: string
  bandeira: string
}

export type Cupom = {
  id: string
  tipo: 'troca' | 'promocional'
  codigo: string
  valor: number
  usado: boolean
}


export type Customer = {
    id: string
    nome: string
    genero: string
    dataNascimento: string
    cpf: string
    telefone:{
        numero: string
    }
    email: string
    senha: string
    ativo: boolean
    enderecos: Address[]
    cartoes: CreditCard[]
    cupons: Cupom[]
}

export type Product = {
    id: string
    nome: string
    categoria: string
    marca: string
    preco: number
    estoque: number
    ativo: boolean
    imagem?: string
}

export type CartItem = {
    product: Product
    quantidade: number
}

export type OrderStatus =
  | 'EM ABERTO'
  | 'EM PROCESSAMENTO'
  | 'PAGAMENTO REALIZADO'
  | 'EM TRÂNSITO'
  | 'ENTREGUE'
  | 'CANCELADO'
  | 'TROCA SOLICITADA'
  | 'TROCA ACEITA'
  | 'TROCA NEGADA'
  | 'ITEM ENVIADO'
  | 'ITEM RECEBIDO'
  | 'TROCA PROCESSADA'

  export type Order = {
    id: string
    customerId: string
    itens: CartItem[]
    enderecoEntrega: Address
    total: number
    status: OrderStatus
    dataCriacao: string
    cupomUtilizado: string[]
  }