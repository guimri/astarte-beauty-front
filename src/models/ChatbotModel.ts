import type { Product } from "./types";

export type ChatMessage = {
    id: string
    autor: 'usuario' | 'bot'
    texto: string
}

const STANDARD_RESPONSE = 'Posso te ajudar a encontrar produtos! Me conta o que você procura: maquiagem, skincare, ou algo para uma ocasião específica?'

export function generateBotResponse(userMessage: string, products: Product[]): string {
    const texto = userMessage.toLowerCase()

    if (texto.includes('batom') || texto.includes('maquiagem')) {
        const encontrados = products.filter((product) => product.categoria.toLowerCase() === 'maquiagem' && product.ativo)

        if (encontrados.length > 0) {
            const nomes = encontrados.map((product) => product.nome).join(', ')
            return `Temos ótimas opções de maquiagem: ${nomes}. Quer que eu detalhe alguma delas?`
        }
    }

    if (texto.includes('pele') || texto.includes('skincare') || texto.includes('protetor')) {
        const encontrados = products.filter((product) => product.categoria.toLowerCase() === 'skincare' && product.ativo)

        if (encontrados.length > 0) {
            const nomes = encontrados.map((product) => product.nome).join(', ')
            return `Para cuidados com a pele, recomendo: ${nomes}. Posso te ajudar a escolher pelo seu tipo de pele!`
        }
    }

    if (texto.includes('preço') || texto.includes('barato') || texto.includes('promoção')) {
    return 'Você pode conferir todos os preços na página de Produtos. Também aceitamos cupons promocionais no pagamento!'
  }

  if (texto.includes('oi') || texto.includes('olá') || texto.includes('ola')) {
    return 'Olá! Sou a assistente virtual da Astarte Beauty. Como posso te ajudar hoje?'
  }

  return STANDARD_RESPONSE

}