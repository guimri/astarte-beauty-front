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
}

export type Product = {
    id: string
    nome: string
    categoria: string
    marca: string
    preco: number
    estoque: number
    ativo: boolean
}

export type CartItem = {
    product: Product
    quantidade: number
}