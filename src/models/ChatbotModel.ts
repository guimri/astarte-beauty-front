/* RNF0044 (Recomendação personalizada) - item 2.
   Assistente conversacional mockado: interpreta a intenção da mensagem, consulta
   o catálogo e compõe a resposta com os produtos recomendados pelo motor de
   recomendação (RecommendationModel). */

import type { Order, Product } from './types'
import { CATEGORIAS, INDICACOES_USO } from './DomainData'
import { getAvailableStock } from './ProductModel'
import { formatCurrencyBRL } from './Format'
import {
  buildProfile,
  buildSalesPopularity,
  getRecommendations,
  type FeedbackWeights,
  type ScoredProduct,
} from './RecommendationModel'

export type ChatMessage = {
  id: string
  autor: 'usuario' | 'bot'
  texto: string
  recomendacoes?: { productId: string; nome: string; preco: number; categorias: string[] }[]
  aguardaFeedback?: boolean
}

export type ChatContext = {
  products: Product[]
  orders: Order[]
  customerId: string | null
  nomeCliente: string | null
  preferencias: string[]
  feedback: FeedbackWeights
}

type Intencao =
  | 'SAUDACAO'
  | 'RECOMENDACAO'
  | 'CATEGORIA'
  | 'PRODUTO'
  | 'PRECO'
  | 'ENTREGA'
  | 'TROCA'
  | 'CUPOM'
  | 'PREFERENCIA'
  | 'AGRADECIMENTO'
  | 'DESCONHECIDA'

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function contem(texto: string, termos: string[]): boolean {
  return termos.some((termo) => texto.includes(termo))
}

export function detectIntent(mensagem: string): Intencao {
  const texto = normalizar(mensagem)

  if (contem(texto, ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'eae'])) return 'SAUDACAO'
  if (contem(texto, ['obrigad', 'valeu', 'legal', 'perfeito'])) return 'AGRADECIMENTO'
  if (contem(texto, ['troca', 'devolver', 'devolucao'])) return 'TROCA'
  if (contem(texto, ['cupom', 'cupons', 'desconto', 'promocao'])) return 'CUPOM'
  if (contem(texto, ['frete', 'entrega', 'prazo', 'chega'])) return 'ENTREGA'
  if (contem(texto, ['prefiro', 'minha pele', 'meu cabelo', 'tenho pele', 'gosto de']))
    return 'PREFERENCIA'
  if (contem(texto, ['recomend', 'sugest', 'sugere', 'indica', 'o que eu', 'me ajuda a escolher']))
    return 'RECOMENDACAO'
  if (contem(texto, ['preco', 'valor', 'custa', 'barato', 'caro'])) return 'PRECO'

  return 'DESCONHECIDA'
}

/* Identifica categorias e indicações de uso citadas na mensagem */
export function extractTopics(mensagem: string): { categorias: string[]; indicacoes: string[] } {
  const texto = normalizar(mensagem)

  const categorias = CATEGORIAS.filter((categoria) => texto.includes(normalizar(categoria)))
  const indicacoes = INDICACOES_USO.filter((indicacao) => texto.includes(normalizar(indicacao)))

  const sinonimos: Record<string, string> = {
    batom: 'Maquiagem',
    base: 'Maquiagem',
    rimel: 'Maquiagem',
    mascara: 'Maquiagem',
    pele: 'Skincare',
    rosto: 'Skincare',
    protetor: 'Skincare',
    serum: 'Skincare',
    hidratante: 'Skincare',
    cabelo: 'Haircare',
    shampoo: 'Haircare',
    condicionador: 'Haircare',
    perfume: 'Perfumes',
    fragrancia: 'Perfumes',
    corpo: 'Corpo e Banho',
    banho: 'Corpo e Banho',
  }

  Object.entries(sinonimos).forEach(([termo, categoria]) => {
    if (texto.includes(termo) && !categorias.includes(categoria)) {
      categorias.push(categoria)
    }
  })

  return { categorias, indicacoes }
}

function listarProdutos(itens: ScoredProduct[]): string {
  return itens
    .map((item) => `• ${item.product.nome} (${item.product.marca}) — ${formatCurrencyBRL(item.product.preco)}`)
    .join('\n')
}

function saudacao(nome: string | null): string {
  return nome ? `Olá, ${nome.split(' ')[0]}!` : 'Olá!'
}

export type BotReply = {
  texto: string
  recomendacoes: ScoredProduct[]
  aguardaFeedback: boolean
}

/* Compõe a resposta do assistente a partir da intenção e do catálogo real */
export function generateBotResponse(mensagem: string, contexto: ChatContext): BotReply {
  const intencao = detectIntent(mensagem)
  const { categorias, indicacoes } = extractTopics(mensagem)

  const perfil = contexto.customerId
    ? buildProfile(contexto.customerId, contexto.orders)
    : { afinidadeCategoria: {}, marcasFrequentes: [], ticketMedio: 0, totalCompras: 0 }

  const popularidade = buildSalesPopularity(contexto.orders)
  const preferencias = [...contexto.preferencias, ...indicacoes]

  const recomendar = (limite = 3, foco?: string[]) =>
    getRecommendations(
      contexto.products,
      perfil,
      popularidade,
      contexto.feedback,
      preferencias,
      limite,
      foco
    )

  const semRecomendacao = { recomendacoes: [] as ScoredProduct[], aguardaFeedback: false }

  switch (intencao) {
    case 'SAUDACAO': {
      const base = `${saudacao(contexto.nomeCliente)} Sou a assistente da Astarte Beauty.`
      if (perfil.totalCompras > 0) {
        const itens = recomendar(3)
        return {
          texto: `${base} Como você já comprou conosco ${perfil.totalCompras} vez(es), separei sugestões com a sua cara:\n${listarProdutos(
            itens
          )}\n\nEssas sugestões fazem sentido para você?`,
          recomendacoes: itens,
          aguardaFeedback: itens.length > 0,
        }
      }
      return {
        texto: `${base} Posso recomendar produtos, explicar sobre frete, cupons e trocas. Me conta o que você procura — maquiagem, skincare, haircare, perfumes ou algo para corpo e banho?`,
        ...semRecomendacao,
      }
    }

    case 'PREFERENCIA': {
      const itens = recomendar(3, categorias.length > 0 ? categorias : undefined)
      const preferenciaTexto =
        indicacoes.length > 0 ? ` para ${indicacoes.join(' e ').toLowerCase()}` : ''
      return {
        texto: `Anotei a sua preferência${preferenciaTexto}. Com base nisso e no seu histórico, recomendo:\n${listarProdutos(
          itens
        )}\n\nGostou dessas indicações?`,
        recomendacoes: itens,
        aguardaFeedback: itens.length > 0,
      }
    }

    case 'RECOMENDACAO':
    case 'CATEGORIA':
    case 'PRODUTO':
    case 'DESCONHECIDA': {
      const foco = categorias.length > 0 ? categorias : undefined
      const itens = recomendar(3, foco)

      if (itens.length === 0) {
        return {
          texto: 'Não encontrei produtos disponíveis para esse pedido agora. Quer tentar outra categoria? Temos maquiagem, skincare, haircare, perfumes e corpo e banho.',
          ...semRecomendacao,
        }
      }

      const contextoTexto = foco
        ? `Para ${foco.join(' e ').toLowerCase()}, estas são minhas indicações`
        : perfil.totalCompras > 0
          ? 'Considerando o seu histórico de compras e o que está saindo mais na loja, recomendo'
          : 'Estas são as escolhas que mais combinam com o momento da loja'

      const destaque = itens[0]

      return {
        texto: `${contextoTexto}:\n${listarProdutos(
          itens
        )}\n\nComeçaria pelo ${destaque.product.nome}: ${destaque.motivo}. As sugestões te ajudaram?`,
        recomendacoes: itens,
        aguardaFeedback: true,
      }
    }

    case 'PRECO': {
      const itens = recomendar(3, categorias.length > 0 ? categorias : undefined)
      const maisAcessiveis = [...itens].sort((a, b) => a.product.preco - b.product.preco)
      return {
        texto:
          maisAcessiveis.length > 0
            ? `Dentro do que recomendo para você, o melhor custo é o ${maisAcessiveis[0].product.nome} por ${formatCurrencyBRL(
                maisAcessiveis[0].product.preco
              )}. Veja as opções:\n${listarProdutos(
                maisAcessiveis
              )}\n\nTambém aceitamos cupons promocionais e de troca no pagamento. Essas opções servem?`
            : 'Você pode conferir todos os preços na página de Produtos, com filtro por faixa de preço. Também aceitamos cupons no pagamento.',
        recomendacoes: maisAcessiveis,
        aguardaFeedback: maisAcessiveis.length > 0,
      }
    }

    case 'ENTREGA':
      return {
        texto: 'O frete é calculado no checkout a partir do endereço de entrega escolhido e do peso dos itens do carrinho. Compras acima de R$ 299,00 têm frete grátis, e o prazo estimado aparece junto do valor.',
        ...semRecomendacao,
      }

    case 'TROCA':
      return {
        texto: 'A troca pode ser solicitada em "Meus pedidos", nos pedidos com status ENTREGUE. Você escolhe os itens e as quantidades, o administrador autoriza, você despacha e, quando recebermos, geramos um cupom de troca no valor dos itens para usar em compras futuras.',
        ...semRecomendacao,
      }

    case 'CUPOM':
      return {
        texto: 'Seus cupons ficam em "Minha conta > Cupons". No checkout você pode combinar um cupom promocional por compra com quantos cupons de troca precisar, e ainda completar o valor com cartão de crédito. Se os cupons superarem o total, geramos um novo cupom com a diferença.',
        ...semRecomendacao,
      }

    case 'AGRADECIMENTO':
      return {
        texto: 'Eu que agradeço! Se quiser, posso sugerir mais produtos ou te ajudar com frete, cupons e trocas.',
        ...semRecomendacao,
      }
  }
}

export function buildInitialMessage(nomeCliente: string | null): ChatMessage {
  return {
    id: crypto.randomUUID(),
    autor: 'bot',
    texto: `${saudacao(nomeCliente)} Sou a assistente virtual da Astarte Beauty. Posso recomendar produtos com base no seu histórico, tirar dúvidas sobre frete, cupons e trocas. Como posso ajudar?`,
  }
}

export function describeAvailability(product: Product): string {
  const disponivel = getAvailableStock(product)
  return disponivel > 0 ? `${disponivel} unidade(s) disponível(is)` : 'indisponível no momento'
}
