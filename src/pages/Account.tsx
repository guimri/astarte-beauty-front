import { Link } from 'react-router-dom'
import { useApp } from '../controllers/AppController'


function Account() {
    const {loggedInCustomer} = useApp()

    if (!loggedInCustomer) {
        return (
            <div>
                <h2>Minha conta</h2>
                <p>Você precisa estar logado para ver seus dados.</p>
                <Link to="/entrar">Entrar</Link>
            </div>
        )
    }

    const availableCupons = loggedInCustomer.cupons.filter((cupom) => !cupom.usado)
    const usedCupons = loggedInCustomer.cupons.filter((cupom) => cupom.usado)

    return (
        <div>
            <h2>Minha conta</h2>
            <p>Nome: {loggedInCustomer.nome}</p>
            <p>Email: {loggedInCustomer.email}</p>
            <p>CPF: {loggedInCustomer.cpf}</p>

            <h3>Meus cupons</h3>

            <h4>Disponíveis</h4>
            {availableCupons.length === 0 && <p>Nenhum cupom disponível.</p>}
            <ul>
                {availableCupons.map((cupom) => (
                <li key={cupom.id}>
                    Cupom de {cupom.tipo} - R$ {cupom.valor.toFixed(2)}
                </li>
                ))}
            </ul>

            <h4>Já utilizados</h4>
            {usedCupons.length === 0 && <p>Nenhum cupom utilizado ainda.</p>}
            <ul>
                {usedCupons.map((cupom) => (
                <li key={cupom.id}>
                    Cupom de {cupom.tipo} - R$ {cupom.valor.toFixed(2)} (usado)
                </li>
                ))}
            </ul>

            <h3>Meus endereços</h3>
            <ul>
                {loggedInCustomer.enderecos.map((endereco) => (
                <li key={endereco.id}>
                    {endereco.nomeEndereco} - {endereco.logradouro}, {endereco.numero}
                </li>
                ))}
            </ul>

            <h3>Meus cartões</h3>
            <ul>
                {loggedInCustomer.cartoes.map((cartao) =>(
                <li key={cartao.id}>
                    {cartao.bandeira} terminado em {cartao.numero.slice(-4)}
                </li>
                ))}
            </ul>
        </div>
    )
}

export default Account