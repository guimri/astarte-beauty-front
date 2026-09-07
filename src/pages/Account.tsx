import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useApp } from '../controllers/AppController'
import '../views/components/Tabs.css'

type Aba = 'dados' | 'enderecos' | 'cartoes' | 'cupons'

function Account() {
  const { loggedInCustomer } = useApp()
  const [aba, setAba] = useState<Aba>('dados')

  if (!loggedInCustomer) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Entre para acessar seu perfil</h1>
        <Link to="/entrar">
          <button style={{ marginTop: 'var(--space-4)' }}>Acessar minha conta</button>
        </Link>
      </div>
    )
  }

  const cuponsDisponiveis = loggedInCustomer.cupons.filter((cupom) => !cupom.usado)
  const cuponsUsados = loggedInCustomer.cupons.filter((cupom) => cupom.usado)

  const abas: { id: Aba; label: string }[] = [
    { id: 'dados', label: 'Dados' },
    { id: 'enderecos', label: 'Endereços' },
    { id: 'cartoes', label: 'Cartões' },
    { id: 'cupons', label: 'Cupons' },
  ]

  return (
    <div className="page">
      <p className="eyebrow tracking-luxe">Minha conta</p>
      <h1>{loggedInCustomer.nome}</h1>

      <div className="tabs">
        {abas.map((item) => (
          <button
            key={item.id}
            className={aba === item.id ? 'tabs__trigger tabs__trigger--active' : 'tabs__trigger'}
            onClick={() => setAba(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {aba === 'dados' && (
        <div className="card" style={{ maxWidth: 420 }}>
          <p style={{ margin: 0 }}>{loggedInCustomer.nome}</p>
          <p style={{ margin: 0 }}>{loggedInCustomer.email}</p>
          <p style={{ margin: 0 }}>CPF: {loggedInCustomer.cpf}</p>
        </div>
      )}

      {aba === 'enderecos' && (
        <div>
          {loggedInCustomer.enderecos.length === 0 && (
            <p>Você ainda não possui endereços cadastrados.</p>
          )}
          <ul>
            {loggedInCustomer.enderecos.map((endereco) => (
              <li key={endereco.id}>
                {endereco.nomeEndereco} — {endereco.logradouro}, {endereco.numero}
              </li>
            ))}
          </ul>
        </div>
      )}

      {aba === 'cartoes' && (
        <div>
          {loggedInCustomer.cartoes.length === 0 && <p>Nenhum cartão cadastrado.</p>}
          <ul>
            {loggedInCustomer.cartoes.map((cartao) => (
              <li key={cartao.id}>
                {cartao.bandeira} terminado em {cartao.numero.slice(-4)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {aba === 'cupons' && (
        <div>
          <h4>Disponíveis</h4>
          {cuponsDisponiveis.length === 0 && <p>Nenhum cupom disponível.</p>}
          <ul>
            {cuponsDisponiveis.map((cupom) => (
              <li key={cupom.id}>
                Cupom de {cupom.tipo} — <span className="price">R$ {cupom.valor.toFixed(2)}</span>
              </li>
            ))}
          </ul>

          <h4>Já utilizados</h4>
          {cuponsUsados.length === 0 && <p>Nenhum cupom utilizado ainda.</p>}
          <ul>
            {cuponsUsados.map((cupom) => (
              <li key={cupom.id}>
                Cupom de {cupom.tipo} — R$ {cupom.valor.toFixed(2)} (usado)
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default Account