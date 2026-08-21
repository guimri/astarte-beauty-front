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