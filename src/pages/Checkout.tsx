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
import '../views/components/Checkout.css'

function Checkout() {
    const { loggedInCustomer, cart, addAddress, addCard, confirmPayment, placeOrder } = useApp()
    const navigate = useNavigate()

    const [selectedAddressId, setSelectedAddressId] = useState('')
    const [nomeEndereco, setNomeEndereco] = useState('')
    const [tipoResidencia, setTipoResidencia] = useState('')
    const [tipoLogradouro, setTipoLogradouro] = useState('')
    const [logradouro, setLogradouro] = useState('')
    const [numero, setNumero] = useState('')
    const [bairro, setBairro] = useState('')
    const [cep, setCep] = useState('')
    const [cidade, setCidade] = useState('')
    const [estado, setEstado] = useState('')
    const [pais, setPais] = useState('')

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
            <div className="page" style={{ textAlign: 'center' }}>
                <h1>Entre para finalizar</h1>
                <Link to="/entrar">
                    <button style={{ marginTop: 'var(--space-4)' }}>Acessar minha conta</button>
                </Link>
            </div>
        )
    }

    if (cart.length === 0) {
        return (
            <div className="page" style={{ textAlign: 'center' }}>
                <h1>Seu carrinho está vazio</h1>
                <Link to="/produtos">
                    <button style={{ marginTop: 'var(--space-4)' }}>Ver produtos</button>
                </Link>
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
            pais,
        }

        addAddress(loggedInCustomer!.id, newAddress)
        setSelectedAddressId(newAddress.id)
        setNomeEndereco('')
        setTipoResidencia('')
        setTipoLogradouro('')
        setLogradouro('')
        setNumero('')
        setBairro('')
        setCep('')
        setCidade('')
        setEstado('')
        setPais('')
    }

    function handleAddCard(event: React.FormEvent) {
        event.preventDefault()

        const newCard = {
            id: crypto.randomUUID(),
            numero: numeroCartao,
            nomeTitular,
            bandeira,
            cvv,
            validade,
        }

        addCard(loggedInCustomer!.id, newCard)
        setNumeroCartao('')
        setNomeTitular('')
        setBandeira('')
        setCvv('')
        setValidade('')
    }

    function toggleCardSelected(cardId: string) {
        setSelectedCardId((prev) =>
            prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
        )
    }

    function toggleCupomSelected(cupomId: string) {
        setSelectedCuponsId((prev) =>
            prev.includes(cupomId) ? prev.filter((id) => id !== cupomId) : [...prev, cupomId]
        )
    }

    function handleConfirmPayment() {
        setPaymentError('')

        if (!selectedAddressId) {
            setPaymentError('Selecione um endereço de entrega.')
            return
        }

        if (!validateOnlyOnePromotionalCupom(selectedCupons)) {
            setPaymentError('Apenas um cupom promocional pode ser utilizado por compra.')
            return
        }

        const allocations: CardAllocation[] = selectedCardId.map((cartaoId) => ({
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
        <div className="page">
            <h1>Checkout</h1>

            <div className="checkout-layout">
                <div className="stack" style={{ gap: 'var(--space-7)' }}>
                    <section>
                        <h2>1. Endereço de entrega</h2>

                        <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
                            {loggedInCustomer.enderecos.map((endereco) => (
                                <label key={endereco.id} className="checkout-option">
                                    <input
                                        type="radio"
                                        name="endereco"
                                        checked={selectedAddressId === endereco.id}
                                        onChange={() => setSelectedAddressId(endereco.id)}
                                    />
                                    <span>
                                        <strong>{endereco.nomeEndereco}</strong>
                                        <span className="checkout-option__detail">
                                            {endereco.logradouro}, {endereco.numero} — {endereco.cidade}/
                                            {endereco.estado} — CEP {endereco.cep}
                                        </span>
                                    </span>
                                </label>
                            ))}
                        </div>

                        <form onSubmit={handleAddAddress} className="checkout-subcard">
                            <p className="eyebrow tracking-luxe">Novo endereço</p>
                            <div className="checkout-subcard__grid">
                                <div>
                                    <label>Nome do endereço</label>
                                    <input value={nomeEndereco} onChange={(e) => setNomeEndereco(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Tipo de residência</label>
                                    <input value={tipoResidencia} onChange={(e) => setTipoResidencia(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Tipo de logradouro</label>
                                    <input value={tipoLogradouro} onChange={(e) => setTipoLogradouro(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Logradouro</label>
                                    <input value={logradouro} onChange={(e) => setLogradouro(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Número</label>
                                    <input value={numero} onChange={(e) => setNumero(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Bairro</label>
                                    <input value={bairro} onChange={(e) => setBairro(e.target.value)} required />
                                </div>
                                <div>
                                    <label>CEP</label>
                                    <input value={cep} onChange={(e) => setCep(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Cidade</label>
                                    <input value={cidade} onChange={(e) => setCidade(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Estado</label>
                                    <input value={estado} onChange={(e) => setEstado(e.target.value)} required />
                                </div>
                                <div>
                                    <label>País</label>
                                    <input value={pais} onChange={(e) => setPais(e.target.value)} required />
                                </div>
                            </div>
                            <button type="submit" className="btn-outline" style={{ marginTop: 'var(--space-4)' }}>
                                Usar este endereço
                            </button>
                        </form>
                    </section>

                    <section>
                        <h2>2. Pagamento</h2>

                        <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
                            {loggedInCustomer.cartoes.length === 0 && (
                                <p style={{ color: 'var(--color-muted-foreground)' }}>Nenhum cartão cadastrado.</p>
                            )}

                            {loggedInCustomer.cartoes.map((cartao) => (
                                <div key={cartao.id} className="checkout-option">
                                    <label className="row" style={{ marginBottom: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={selectedCardId.includes(cartao.id)}
                                            onChange={() => toggleCardSelected(cartao.id)}
                                        />
                                        <span>
                                            <strong>{cartao.bandeira} •••• {cartao.numero.slice(-4)}</strong>
                                            <span className="checkout-option__detail">{cartao.nomeTitular}</span>
                                        </span>
                                    </label>

                                    {selectedCardId.includes(cartao.id) && (
                                        <input
                                            type="number"
                                            placeholder="Valor a pagar neste cartão"
                                            value={cardValues[cartao.id] ?? ''}
                                            style={{ maxWidth: 200, marginBottom: 0, marginLeft: 'auto' }}
                                            onChange={(e) =>
                                                setCardValues((prev) => ({ ...prev, [cartao.id]: e.target.value }))
                                            }
                                        />
                                    )}
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handleAddCard} className="checkout-subcard">
                            <p className="eyebrow tracking-luxe">Novo cartão</p>
                            <div className="checkout-subcard__grid">
                                <div>
                                    <label>Número do cartão</label>
                                    <input value={numeroCartao} onChange={(e) => setNumeroCartao(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Nome do titular</label>
                                    <input value={nomeTitular} onChange={(e) => setNomeTitular(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Bandeira</label>
                                    <input value={bandeira} onChange={(e) => setBandeira(e.target.value)} required />
                                </div>
                                <div>
                                    <label>Validade</label>
                                    <input value={validade} onChange={(e) => setValidade(e.target.value)} required />
                                </div>
                                <div>
                                    <label>CVV</label>
                                    <input value={cvv} onChange={(e) => setCvv(e.target.value)} required />
                                </div>
                            </div>
                            <button type="submit" className="btn-outline" style={{ marginTop: 'var(--space-4)' }}>
                                Salvar cartão no perfil
                            </button>
                        </form>
                    </section>

                    <section>
                        <h2>3. Cupons</h2>

                        <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
                            {availableCupons.length === 0 && (
                                <p style={{ color: 'var(--color-muted-foreground)' }}>Nenhum cupom disponível.</p>
                            )}

                            {availableCupons.map((cupom) => (
                                <label key={cupom.id} className="checkout-option">
                                    <input
                                        type="checkbox"
                                        checked={selectedCuponsId.includes(cupom.id)}
                                        onChange={() => toggleCupomSelected(cupom.id)}
                                    />
                                    <span className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
                                        <span>
                                            <strong>{cupom.codigo}</strong>
                                            <span className="checkout-option__detail">
                                                {cupom.tipo === 'troca' ? 'Cupom de troca' : 'Promocional'}
                                            </span>
                                        </span>
                                        <span className="price">R$ {cupom.valor.toFixed(2)}</span>
                                    </span>
                                </label>
                            ))}
                        </div>
                    </section>
                </div>

                <aside className="card checkout-summary">
                    <h2>Resumo do pedido</h2>

                    <ul className="checkout-summary__items">
                        {cart.map((item) => (
                            <li key={item.product.id}>
                                <span className="checkout-option__detail">
                                    {item.quantidade}× {item.product.nome}
                                </span>
                                <span>R$ {(item.product.preco * item.quantidade).toFixed(2)}</span>
                            </li>
                        ))}
                    </ul>

                    <hr />

                    <div className="row" style={{ justifyContent: 'space-between' }}>
                        <span className="eyebrow">Subtotal</span>
                        <span>R$ {total.toFixed(2)}</span>
                    </div>
                    <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
                        <span className="eyebrow">Cupons</span>
                        <span style={{ color: 'var(--color-teal)' }}>-R$ {totalCupons.toFixed(2)}</span>
                    </div>

                    <hr />

                    <div className="row" style={{ justifyContent: 'space-between' }}>
                        <span>Total</span>
                        <span className="price" style={{ fontSize: '1.2rem' }}>
                            R$ {remaining.toFixed(2)}
                        </span>
                    </div>

                    {paymentError && <p className="error-text">{paymentError}</p>}
                    {paymentConfirmed && <p className="success-text">Pagamento validado com sucesso!</p>}

                    <button
                        type="button"
                        onClick={handleConfirmPayment}
                        style={{ width: '100%', marginTop: 'var(--space-5)' }}
                    >
                        Concluir pedido
                    </button>
                </aside>
            </div>
        </div>
    )
}

export default Checkout