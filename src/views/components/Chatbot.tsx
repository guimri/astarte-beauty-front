import { useState } from 'react'
import { generateBotResponse } from '../../models/ChatbotModel'
import { products } from '../../models/ProductsData'
import type { ChatMessage } from '../../models/ChatbotModel'

function Chatbot() {
    const [isOpen, setIsopen] = useState(false)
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
            <button onClick={() => setIsopen(true)} style={{ position: 'fixed', bottom: 20, right: 20}}>Falar com a assistente</button>
        )
    }

    return (
        <div style={{ position: 'fixed', bottom: 20, right: 20, width: 300, border: '1px solid #ccc', backgroundColor: 'white', padding: 10}}>
            <div>
                <strong>Assistente Astarte</strong>
                <button onClick={() => setIsopen(false)} style={{float : 'right'}}>Fechar</button>
            </div>

            <div style={{ maxHeight: 250, overflowY: 'auto', margin: '10px 0'}}>
                {mensagens.map((mensagem) => (
                    <p key={mensagem.id}>
                        <strong>{mensagem.autor === 'bot' ? 'Assistente: ' : 'Você: '}</strong>
                        {mensagem.texto}
                    </p>
                ))}
            </div>

            <form onSubmit={handleSend}>
                <input value={textoInput} onChange={(e) => setTextoInput(e.target.value)} placeholder="Digite o que quiser..."></input>
                <button type="submit">Enviar</button>
            </form>
        </div>
    )
}

export default Chatbot