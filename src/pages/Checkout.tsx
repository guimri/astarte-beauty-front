import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../controllers/AppController'
import { calculateCartTotal } from '../models/CartModel'
import {
    calculateCuponsTotal,
    calculateRemainingAfterCupons,
    validateOnlyOnePromotionalCupom,
    validateCardAllocations,
} from '../models/PaymentModel'
import type { CardAllocation } from '../models/PaymentModel'

function Checkout() {
    const { loggedInCustomer, cart, addAddress, addCard, confirmPayment, addTestCupom, placeOrder } = useApp()
    const navigate = useNavigate()

    const [selectedAddressId, setSelectedAddressId] = useState('')
    const [showNewAddress, setShowNewAddress] = useState(false)

    const [nomeEndereco, setNomeEndereco] = useState('')
    const [tipoResidencia, setTipoResidencia] = useState('')
    const [tipoLogradouro, setTipoLogradouro] = useState('')
    const [logradouro, setLogradouro] = useState('')
    const [numero, setNumero] = useState('')
    const[bairro, setBairro] = useState('')
    const [cep, setCep] = useState('')
    const [cidade, setCidade] = useState('')
    const [estado, setEstado] = useState('')
    const [pais, setPais] = useState('')

    const [showNewCard, setShowNewCard] = useState(false)
    const [numeroCartao, setNumeroCartao] = useState('')
    const [nomeTitular, setNomeTitular] = useState('')
    const [validade, setValidade] = useState('')
    const [cvv, setCvv] = useState('')
    const [bandeira, setBandeira] = useState('')

    const [selectedCardId, setSelectedCardId] = useState<string[]>([])
    const [cardValues, setCardValues] = useState<Record<string, string>>({})
    const [selectedCuponsId, setSelectedCuponsId] = useState<string[]>([])
    const [paymentError, setPaymentError] = useState('')
    const [paymentConfirmed, setPaymentConfirmed] = useState(false)

    if (!loggedInCustomer) {
        return (
            <div className='page'>
                <h2>Finalizar compra</h2>
                <p>Você precisa estar logado para finalizar a compra.</p>
                <Link to="/entrar">Ir para login</Link>
            </div>
        )
    }

    if (cart.length === 0) {
        return (
            <div className='page'>
                <h2>Finalizar compra</h2>
                <p>Seu carrinho está vazio.</p>
            </div>
        )
    }

    const total = calculateCartTotal(cart)
    const availableCupons = loggedInCustomer.cupons.filter((cupom) => !cupom.usado)
    const selectedCupons = availableCupons.filter((cupom) => selectedCuponsId.includes(cupom.id))
    const totalCupons = calculateCuponsTotal(selectedCupons)
    const remaining = calculateRemainingAfterCupons(total, selectedCupons)

    function handleAddAddress(event: React.FormEvent) {
        event.preventDefault()

        const newAddress = {
            id: crypto.randomUUID(),
            nomeEndereco,
            tipoResidencia,
            tipoLogradouro,
            logradouro,
            numero,
            bairro,
            cep,
            cidade,
            estado,
            pais
        }

        addAddress(loggedInCustomer!.id, newAddress)
        setSelectedAddressId(newAddress.id)
        setShowNewAddress(false)
    }

    function handleAddCard(event: React.FormEvent) {
        event.preventDefault()

        const newCard = {
            id: crypto.randomUUID(),
            numero: numeroCartao,
            nomeTitular,
            bandeira,
            cvv,
            validade
        }

        addCard(loggedInCustomer!.id, newCard)
        setShowNewCard(false)
        setNumeroCartao('')
        setNomeTitular('')
        setBandeira('')
        setCvv('')
    }

    function toggleCardSelected(cardId: string) {
        setSelectedCardId((prev) =>
        prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId])
    }

    function toggleCupomSelected(cupomId: string) {
        setSelectedCuponsId((prev) =>
            prev.includes(cupomId) ? prev.filter((id) => id !== cupomId) : [...prev, cupomId])
    }

    function handleConfirmPayment() {
        setPaymentError('')

        if (!validateOnlyOnePromotionalCupom(selectedCupons)) {
            setPaymentError('Apenas um cupom promocional pode ser utilizado por compra.')
            return
        }

        const allocations: CardAllocation[] = selectedCardId.map((cartaoId) =>({
        cartaoId,
        valor: Number(cardValues[cartaoId] ?? 0),
    }))

    const validation = validateCardAllocations(allocations, remaining)

    if (!validation.valido) {
        setPaymentError(validation.mensagem ?? 'Pagamento inválido.')
        return
    }

    confirmPayment(loggedInCustomer!.id, selectedCuponsId)
    const enderecoEscolhido = loggedInCustomer!.enderecos.find(
      (endereco) => endereco.id === selectedAddressId
    )!
 
    placeOrder(loggedInCustomer!.id, cart, enderecoEscolhido, total, selectedCuponsId)
 
    setPaymentConfirmed(true)
    navigate('/pedidos')
    }

    return (
        <div className='page'>
            <h2>Finalizar compra</h2>
            <p>Total do Pedido: <span className='price'>R$ {total.toFixed(2)}</span></p>

            <div className='card' style={{ marginBottom: 'var(--space-5)' }}>
            <h3>Selecione um endereço</h3>

            {loggedInCustomer.enderecos.length === 0 && (
                <p>Você ainda não possui endereços cadastrados.</p>
            )}

            <div className='stack'>
            {loggedInCustomer.enderecos.map((endereco) => (
                    <label key={endereco.id} className='row'>
                        <input
                            type="radio"
                            name="endereco"
                            checked={selectedAddressId === endereco.id}
                            onChange={() => setSelectedAddressId(endereco.id)}
                        />
                        {endereco.nomeEndereco} - {endereco.logradouro}, {endereco.numero} - {' '}
                        {endereco.cidade}/{endereco.estado}
                    </label>
            ))}
        </div>

            <button type="button"  className='btn-outline' style={{ marginTop: 'var(--space-3)' }}onClick={() => setShowNewAddress(!showNewAddress)}>
                {showNewAddress ? 'Cancelar' : 'Adicionar novo endereço'}
            </button>

            {showNewAddress && (
                <form onSubmit={handleAddAddress} style={{ marginTop: 'var(--space-4)' }}>
                        <label>Nome do endereço (ex: Casa, Trabalho):</label>
                        <input
                            type="text"
                            value={nomeEndereco}
                            onChange={(e) => setNomeEndereco(e.target.value)}
                            required
                        />

                        <label>Tipo de residência:</label>
                        <input
                            type="text"
                            value={tipoResidencia}
                            onChange={(e) => setTipoResidencia(e.target.value)}
                            required
                        />

                        <label>Tipo de logradouro:</label>
                        <input
                            type="text"
                            value={tipoLogradouro}
                            onChange={(e) => setTipoLogradouro(e.target.value)}
                            required
                        />

                        <label>Logradouro:</label>
                        <input
                            type="text"
                            value={logradouro}
                            onChange={(e) => setLogradouro(e.target.value)}
                            required
                        />

                        <label>Número:</label>
                        <input
                            type="text"
                            value={numero}
                            onChange={(e) => setNumero(e.target.value)}
                            required
                        />

                        <label>Bairro:</label>
                        <input
                            type="text"
                            value={bairro}
                            onChange={(e) => setBairro(e.target.value)}
                            required
                        />

                        <label>CEP:</label>
                        <input
                            type="text"
                            value={cep}
                            onChange={(e) => setCep(e.target.value)}
                            required
                        />

                        <label>Cidade:</label>
                        <input
                            type="text"
                            value={cidade}
                            onChange={(e) => setCidade(e.target.value)}
                            required
                        />

                        <label>Estado:</label>
                        <input
                            type="text"
                            value={estado}
                            onChange={(e) => setEstado(e.target.value)}
                            required
                        />

                        <label>País:</label>
                        <input
                            type="text"
                            value={pais}
                            onChange={(e) => setPais(e.target.value)}
                            required
                        />

                        <button type="submit">Salvar endereço</button>
                </form>
            )}
        </div>

                <div className='card' style={{ marginBottom: 'var(--space-5)' }}>
                    <h3>Cupons</h3>

                    {availableCupons.length === 0 && <p>Você não tem cupons disponíveis</p>}

                <div className='stack'>
                    {availableCupons.map((cupom) => (
                        <label key={cupom.id} className='row'>
                            <input
                                type = "checkbox"
                                checked = {selectedCuponsId.includes(cupom.id)}
                                onChange = {() => toggleCupomSelected(cupom.id)}
                            />

                        Cupom {cupom.tipo} - R$ {cupom.valor.toFixed(2)}
                        </label>
                    ))}
                </div>

                    <button
                        type = "button"
                        className='btn-outline'
                        style={{ marginTop: 'var(--space-3)' }}
                        onClick={() =>
                            addTestCupom(loggedInCustomer!.id, {
                                id: crypto.randomUUID(),
                                tipo: 'promocional',
                                valor: 15,
                                codigo: 'CUPOM15',
                                usado: false,
                            })
                        }
                        >
                            (Teste) Gerar cupom promocional de R$ 15,00
                        </button>
                    </div>

                        <div className='card' style={{ marginBottom: 'var(--space-5)' }}>
                        <h3>Cartões de crédito</h3>

                        {loggedInCustomer.cartoes.length === 0 && <p>Nenhum cartão cadastrado.</p>}

                        <div className='stack'>
                        {loggedInCustomer.cartoes.map((cartao) => (
                            <div key={cartao.id} className='row'>
                                <label className='row' style={{ marginBottom: 0 }}>
                                    <input
                                        type = "checkbox"
                                        checked = {selectedCardId.includes(cartao.id)}
                                        onChange={() => toggleCardSelected(cartao.id)}
                                    />
  
                                    {cartao.bandeira} terminado em {cartao.numero.slice(-4)}
                                </label>

                                {selectedCardId.includes(cartao.id) && (
                                    <input
                                        type = "number"
                                        placeholder = "Valor a pagar neste cartão"
                                        value = {cardValues[cartao.id] ?? ''}
                                        style={{ maxWidth: 200, marginBottom: 0 }}
                                        onChange={(e) =>
                                            setCardValues((prev) => ({ ...prev, [cartao.id]: e.target.value}))
                                        }
                                    />
                                )}
                                    </div>
                                ))}
                                </div>


                        <button type="button"  style={{ marginTop: 'var(--space-3)' }} onClick={() => setShowNewCard(!showNewCard)}>
                            {showNewCard ? 'Cancelar' : 'Adicionar novo cartão'}
                        </button>

                        {showNewCard && (
                            <form onSubmit={handleAddCard} style={{ marginTop: 'var(--space-4)' }}>

                                    <label>Número do cartão:</label>
                                    <input value={numeroCartao} onChange={(e) =>
                                        setNumeroCartao(e.target.value)} required />

                                    <label>Nome impresso no cartão:</label>
                                    <input value={nomeTitular} onChange={(e) =>
                                        setNomeTitular(e.target.value)} required />

                                    <label>Bandeira:</label>
                                    <input value={bandeira} onChange={(e) =>
                                        setBandeira(e.target.value)} required />

                                    <label>Validade:</label>
                                    <input value={validade} onChange={(e) =>
                                        setValidade(e.target.value)} required />

                                    <label>CVV:</label>
                                    <input value={cvv} onChange={(e) =>
                                        setCvv(e.target.value)} required />

                                <button type="submit">Salvar cartão</button>
                            </form>
                        )}
                        </div>

                            <div className='card'>
                            <h3>Resumo do pagamento</h3>
                            <p>Total do pedido: <span className='price'> R$ {total.toFixed(2)}</span></p>
                            <p>Total em cupons: <span className='price'>R$ {totalCupons.toFixed(2)}</span></p>
                            <p>Restante a pagar no cartão: <span className='price'>R$ {remaining.toFixed(2)}</span></p>


                            {paymentError && <p className='error-text'> {paymentError}</p>}
                            {paymentConfirmed && <p className='success-text'> Pagamento validado com sucesso!</p>}

                            <button type="button" onClick={handleConfirmPayment} disabled={!selectedAddressId}>
                                Confirmar Pagamento
                            </button>
                            </div>
        </div>
        
    )
}

export default Checkout