import { useState } from 'react'
import { generateBotResponse } from '../../models/ChatbotModel'
import { useApp } from '../../controllers/AppController'
import type { ChatMessage } from '../../models/ChatbotModel'
import AstarteMark from './AstarteMark'
import './Chatbot.css'

function Chatbot() {
    const { products } = useApp()
    const [isOpen, setIsOpen] = useState(false)
    const [mensagens, setMensagens] = useState<ChatMessage[]>([
        {
            id: crypto.randomUUID(),
            autor: 'bot',
            texto: 'Olá! Sou a assistente virtual da Astarte Beauty. Como posso te ajudar hoje?',
        },
    ])

    const [textoInput, setTextoInput] = useState('')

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

        const botResponse: ChatMessage = {
            id: crypto.randomUUID(),
            autor: 'bot',
            texto: generateBotResponse(textoInput, products),
        }

        setMensagens((prev) => [...prev, userMessage, botResponse])
        setTextoInput('')
    }

    if (!isOpen) {
        return (
            <button className="chatbot-toggle" onClick={() => setIsOpen(true)}>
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
                <button className="chatbot-window__close" onClick={() => setIsOpen(false)}>×</button>
            </div>

            <div className="chatbot-window__messages">
                {mensagens.map((mensagem) => (
                    <p key={mensagem.id}
                        className={
                            mensagem.autor === 'bot' ? 'chatbot-bubble chatbot-bubble--bot' : 'chatbot-bubble chatbot-bubble--user'}
                    >
                        {mensagem.texto}
                    </p>
                ))}
            </div>

            <form onSubmit={handleSend} className="chatbot-window__form">
                <input value={textoInput} onChange={(e) => setTextoInput(e.target.value)} placeholder="Digite o que quiser..."></input>
                <button type="submit">Enviar</button>
            </form>
        </div>
    )
}

export default Chatbot