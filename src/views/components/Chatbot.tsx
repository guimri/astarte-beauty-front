/* RNF0044 (Recomendação personalizada) - item 2 e item 3:
   chatbot para busca/dúvidas/sugestões e coleta de feedback do usuário. */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { useSupportController } from '../../controllers/useSupportController'
import { useSessionController } from '../../controllers/useSessionController'
import { buildInitialMessage, type ChatMessage } from '../../models/ChatbotModel'
import AstarteMark from './AstarteMark'
import { formatBRL } from '../../utils/masks'
import './Chatbot.css'

function Chatbot() {
  const { loggedInCustomer } = useSessionController()
  const { askAssistant, registerFeedback } = useSupportController()

  const [isOpen, setIsOpen] = useState(false)
  const [mensagens, setMensagens] = useState<ChatMessage[]>([
    buildInitialMessage(loggedInCustomer?.nome ?? null),
  ])
  const [textoInput, setTextoInput] = useState('')
  const [feedbackDado, setFeedbackDado] = useState<Record<string, boolean>>({})

  function handleSend(event: React.FormEvent) {
    event.preventDefault()

    if (textoInput.trim() === '') {
      return
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      autor: 'usuario',
      texto: textoInput,
    }

    const resposta = askAssistant(textoInput)

    const botMessage: ChatMessage = {
      id: crypto.randomUUID(),
      autor: 'bot',
      texto: resposta.texto,
      recomendacoes: resposta.recomendacoes.map((item) => ({
        productId: item.product.id,
        nome: item.product.nome,
        preco: item.product.preco,
        categorias: item.product.categorias,
      })),
      aguardaFeedback: resposta.aguardaFeedback,
    }

    setMensagens((prev) => [...prev, userMessage, botMessage])
    setTextoInput('')
  }

  function handleFeedback(mensagem: ChatMessage, positivo: boolean) {
    const categorias = Array.from(
      new Set((mensagem.recomendacoes ?? []).flatMap((item) => item.categorias))
    )

    registerFeedback(categorias, positivo)
    setFeedbackDado((prev) => ({ ...prev, [mensagem.id]: positivo }))
  }

  if (!isOpen) {
    return (
      <button className="chatbot-toggle" onClick={() => setIsOpen(true)} aria-label="Abrir assistente">
        <AstarteMark size={18} color="white" />
      </button>
    )
  }

  return (
    <div className="chatbot-window">
      <div className="chatbot-window__header">
        <div className="row" style={{ gap: 'var(--space-2)' }}>
          <AstarteMark size={16} color="var(--color-gold)" />
          <strong>Assistente Astarte</strong>
        </div>
        <button className="chatbot-window__close" onClick={() => setIsOpen(false)} aria-label="Fechar">
          ×
        </button>
      </div>

      <div className="chatbot-window__messages">
        {mensagens.map((mensagem) => (
          <div key={mensagem.id}>
            <p
              className={
                mensagem.autor === 'bot'
                  ? 'chatbot-bubble chatbot-bubble--bot'
                  : 'chatbot-bubble chatbot-bubble--user'
              }
              style={{ whiteSpace: 'pre-line' }}
            >
              {mensagem.texto}
            </p>

            {mensagem.recomendacoes && mensagem.recomendacoes.length > 0 && (
              <div className="chatbot-recommendations">
                {mensagem.recomendacoes.map((item) => (
                  <Link key={item.productId} to={`/produtos/${item.productId}`} className="chatbot-chip">
                    {item.nome} — {formatBRL(item.preco)}
                  </Link>
                ))}
              </div>
            )}

            {mensagem.aguardaFeedback && (
              <div className="chatbot-feedback">
                {feedbackDado[mensagem.id] === undefined ? (
                  <>
                    <span className="eyebrow">Essa sugestão ajudou?</span>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => handleFeedback(mensagem, true)}
                      aria-label="Sim, ajudou"
                    >
                      <ThumbsUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => handleFeedback(mensagem, false)}
                      aria-label="Não ajudou"
                    >
                      <ThumbsDown size={14} />
                    </button>
                  </>
                ) : (
                  <span className="eyebrow">
                    {feedbackDado[mensagem.id]
                      ? 'Obrigada! Vou priorizar sugestões parecidas.'
                      : 'Entendi, vou ajustar as próximas sugestões.'}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="chatbot-window__form">
        <input
          value={textoInput}
          onChange={(e) => setTextoInput(e.target.value)}
          placeholder="Digite o que quiser..."
        />
        <button type="submit">Enviar</button>
      </form>
    </div>
  )
}

export default Chatbot
