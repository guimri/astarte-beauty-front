import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../controllers/AppController'

function Checkout() {
    const { loggedInCustomer, cart, addAddress } = useApp()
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

    if (!loggedInCustomer) {
        return (
            <div>
                <h2>Finalizar compra</h2>
                <p>Você precisa estar logado para finalizar a compra.</p>
                <Link to="/entrar">Ir para login</Link>
            </div>
        )
    }

    if (cart.length === 0) {
        return (
            <div>
                <h2>Finalizar compra</h2>
                <p>Seu carrinho está vazio.</p>
            </div>
        )
    }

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

    return (
        <div>
            <h2>Finalizar compra</h2>
            <h3>Selecione um endereço</h3>

            {loggedInCustomer.enderecos.length === 0 && (
                <p>Você ainda não possui endereços cadastrados.</p>
            )}

            {loggedInCustomer.enderecos.map((endereco) => (
                <div key={endereco.id}>
                    <label>
                        <input
                            type="radio"
                            name="endereco"
                            checked={selectedAddressId === endereco.id}
                            onChange={() => setSelectedAddressId(endereco.id)}
                        />
                        {' '}
                        {endereco.nomeEndereco} - {endereco.logradouro}, {endereco.numero} - {' '}
                        {endereco.cidade}/{endereco.estado}
                    </label>
                </div>
            ))}

            <button type="button" onClick={() => setShowNewAddress(!showNewAddress)}>
                {showNewAddress ? 'Cancelar' : 'Adicionar novo endereço'}
            </button>

            {showNewAddress && (
                <form onSubmit={handleAddAddress}>
                    <div>
                        <label>Nome do endereço (ex: Casa, Trabalho):</label>
                        <input
                            type="text"
                            value={nomeEndereco}
                            onChange={(e) => setNomeEndereco(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Tipo de residência:</label>
                        <input
                            type="text"
                            value={tipoResidencia}
                            onChange={(e) => setTipoResidencia(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Tipo de logradouro:</label>
                        <input
                            type="text"
                            value={tipoLogradouro}
                            onChange={(e) => setTipoLogradouro(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Logradouro:</label>
                        <input
                            type="text"
                            value={logradouro}
                            onChange={(e) => setLogradouro(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Número:</label>
                        <input
                            type="text"
                            value={numero}
                            onChange={(e) => setNumero(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Bairro:</label>
                        <input
                            type="text"
                            value={bairro}
                            onChange={(e) => setBairro(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>CEP:</label>
                        <input
                            type="text"
                            value={cep}
                            onChange={(e) => setCep(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Cidade:</label>
                        <input
                            type="text"
                            value={cidade}
                            onChange={(e) => setCidade(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>Estado:</label>
                        <input
                            type="text"
                            value={estado}
                            onChange={(e) => setEstado(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label>País:</label>
                        <input
                            type="text"
                            value={pais}
                            onChange={(e) => setPais(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit">Salvar endereço</button>
                </form>
            )}
        </div>
        
    )
}

export default Checkout