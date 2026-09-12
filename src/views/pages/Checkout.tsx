/* RF0033 a RF0038, RN0033 a RN0038. */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSessionController } from '../../controllers/useSessionController'
import { useCartController } from '../../controllers/useCartController'
import { useSalesController } from '../../controllers/useSalesController'
import { useSupportController } from '../../controllers/useSupportController'
import AddressForm from '../components/AddressForm'
import CardForm from '../components/CardForm'
import { createEmptyAddress, createEmptyCard } from '../../models/CustomerModel'
import Feedback from '../components/Feedback'
import {
  calculateCupomChange,
  calculateCuponsTotal,
  calculateRemainingAfterCupons,
  isCupomValido,
} from '../../models/PaymentModel'
import { calculateShipping, LIMITE_FRETE_GRATIS } from '../../models/ShippingModel'
import { formatBRL, lastDigits } from '../../utils/masks'
import '../components/Checkout.css'

function Checkout() {
  const { loggedInCustomer, addAddress, addCard } = useSessionController()
  const { itens, total: subtotal, pesoTotal } = useCartController()
  const { placeOrder } = useSalesController()
  const { systemParams } = useSupportController()
  const navigate = useNavigate()

  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [novoEndereco, setNovoEndereco] = useState(createEmptyAddress(['ENTREGA']))
  const [salvarEndereco, setSalvarEndereco] = useState(true)
  const [formEnderecoAberto, setFormEnderecoAberto] = useState(false)

  const [novoCartao, setNovoCartao] = useState(createEmptyCard())
  const [formCartaoAberto, setFormCartaoAberto] = useState(false)

  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([])
  const [cardValues, setCardValues] = useState<Record<string, string>>({})
  const [selectedCupomIds, setSelectedCupomIds] = useState<string[]>([])
  const [simularRecusa, setSimularRecusa] = useState(false)

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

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

  if (itens.length === 0) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Seu carrinho está vazio</h1>
        <Link to="/produtos">
          <button style={{ marginTop: 'var(--space-4)' }}>Ver produtos</button>
        </Link>
      </div>
    )
  }

  /* RF0035 - apenas endereços marcados como entrega podem receber o pedido */
  const enderecosEntrega = loggedInCustomer.enderecos.filter((endereco) =>
    endereco.tipos.includes('ENTREGA')
  )
  const enderecoSelecionado = enderecosEntrega.find((item) => item.id === selectedAddressId) ?? null

  /* RF0034 - frete calculado pelos itens e pelo endereço escolhido */
  const frete = calculateShipping(enderecoSelecionado, pesoTotal, subtotal)
  const valorFrete = frete?.valor ?? 0
  const total = Number((subtotal + valorFrete).toFixed(2))

  const cuponsDisponiveis = loggedInCustomer.cupons.filter((cupom) => isCupomValido(cupom))
  const cuponsSelecionados = cuponsDisponiveis.filter((cupom) => selectedCupomIds.includes(cupom.id))
  const totalCupons = calculateCuponsTotal(cuponsSelecionados)
  const restante = calculateRemainingAfterCupons(total, cuponsSelecionados)
  const troco = calculateCupomChange(total, cuponsSelecionados)

  function handleAddAddress(event: React.FormEvent) {
    event.preventDefault()
    setErros([])

    if (salvarEndereco) {
      /* RF0035 - o novo endereço pode ser incorporado ao perfil do cliente */
      const resultado = addAddress(loggedInCustomer!.id, novoEndereco)
      if (!resultado.ok) {
        setErros(resultado.erros)
        return
      }
      setSelectedAddressId(novoEndereco.id)
      setNovoEndereco(createEmptyAddress(['ENTREGA']))
      setFormEnderecoAberto(false)
      setSucesso('Endereço adicionado ao seu perfil e selecionado para esta entrega.')
    } else {
      setErros([
        'Para usar um endereço no checkout ele precisa ser salvo no perfil. Marque a opção de salvar.',
      ])
    }
  }

  function handleAddCard(event: React.FormEvent) {
    event.preventDefault()
    setErros([])

    const resultado = addCard(loggedInCustomer!.id, novoCartao)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }

    setSelectedCardIds((prev) => [...prev, novoCartao.id])
    setNovoCartao(createEmptyCard())
    setFormCartaoAberto(false)
    setSucesso('Cartão adicionado ao seu perfil e selecionado para esta compra.')
  }

  function toggleCard(cardId: string) {
    setSelectedCardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    )
  }

  function toggleCupom(cupomId: string) {
    setSelectedCupomIds((prev) =>
      prev.includes(cupomId) ? prev.filter((id) => id !== cupomId) : [...prev, cupomId]
    )
  }

  function preencherRestanteNoCartao(cardId: string) {
    const outros = selectedCardIds
      .filter((id) => id !== cardId)
      .reduce((soma, id) => soma + Number(cardValues[id] ?? 0), 0)

    setCardValues((prev) => ({
      ...prev,
      [cardId]: Math.max(0, Number((restante - outros).toFixed(2))).toString(),
    }))
  }

  function handleConfirm() {
    setErros([])
    setSucesso('')

    const resultado = placeOrder({
      enderecoId: selectedAddressId,
      cupomIds: selectedCupomIds,
      alocacoes: selectedCardIds.map((cartaoId) => ({
        cartaoId,
        valor: Number(cardValues[cartaoId] ?? 0),
      })),
      frete: valorFrete,
      simularRecusa,
    })

    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }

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
              {enderecosEntrega.length === 0 && (
                <p style={{ color: 'var(--color-muted-foreground)' }}>
                  Você ainda não tem endereços de entrega cadastrados.
                </p>
              )}

              {enderecosEntrega.map((endereco) => (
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
                      {endereco.tipoLogradouro} {endereco.logradouro}, {endereco.numero} —{' '}
                      {endereco.bairro} — {endereco.cidade}/{endereco.estado} — CEP {endereco.cep}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {!formEnderecoAberto ? (
              <button
                className="btn-outline"
                onClick={() => setFormEnderecoAberto(true)}
                style={{ marginTop: 'var(--space-4)' }}
              >
                Cadastrar novo endereço
              </button>
            ) : (
              <form onSubmit={handleAddAddress} className="checkout-subcard">
                <p className="eyebrow tracking-luxe">Novo endereço</p>
                <AddressForm value={novoEndereco} onChange={setNovoEndereco} />

                <label className="row" style={{ marginTop: 'var(--space-4)', marginBottom: 0, width: 'auto' }}>
                  <input
                    type="checkbox"
                    checked={salvarEndereco}
                    onChange={(e) => setSalvarEndereco(e.target.checked)}
                  />
                  Incorporar este endereço ao meu perfil
                </label>

                <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                  <button type="submit" className="btn-outline">
                    Usar este endereço
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setFormEnderecoAberto(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* RF0034 - resultado do cálculo de frete */}
            {frete && (
              <div className="card" style={{ marginTop: 'var(--space-4)', maxWidth: 'none' }}>
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div>
                    <p className="eyebrow tracking-luxe">Frete calculado</p>
                    <p style={{ margin: 0 }}>
                      {frete.regiao} · entrega em até {frete.prazoDias} dia(s) úteis
                    </p>
                  </div>
                  <p className="price" style={{ margin: 0 }}>
                    {frete.gratis ? 'Grátis' : formatBRL(frete.valor)}
                  </p>
                </div>
                {!frete.gratis && (
                  <p className="eyebrow" style={{ margin: 'var(--space-2) 0 0' }}>
                    Frete grátis em compras acima de {formatBRL(LIMITE_FRETE_GRATIS)}.
                  </p>
                )}
              </div>
            )}
          </section>

          <section>
            <h2>2. Cupons</h2>
            <p className="eyebrow">
              Apenas um cupom promocional por compra. Cupons de troca podem ser combinados.
            </p>

            <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
              {cuponsDisponiveis.length === 0 && (
                <p style={{ color: 'var(--color-muted-foreground)' }}>Nenhum cupom disponível.</p>
              )}

              {cuponsDisponiveis.map((cupom) => (
                <label key={cupom.id} className="checkout-option">
                  <input
                    type="checkbox"
                    checked={selectedCupomIds.includes(cupom.id)}
                    onChange={() => toggleCupom(cupom.id)}
                  />
                  <span className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
                    <span>
                      <strong>{cupom.codigo}</strong>
                      <span className="checkout-option__detail">
                        {cupom.tipo === 'TROCA' ? 'Cupom de troca' : 'Cupom promocional'}
                      </span>
                    </span>
                    <span className="price">{formatBRL(cupom.valor)}</span>
                  </span>
                </label>
              ))}
            </div>

            {troco > 0 && (
              <p className="eyebrow" style={{ marginTop: 'var(--space-3)', color: 'var(--color-amber)' }}>
                Os cupons selecionados superam o valor da compra em {formatBRL(troco)}. Um novo cupom
                de troca com essa diferença será gerado.
              </p>
            )}
          </section>

          <section>
            <h2>3. Pagamento</h2>
            <p className="eyebrow">
              Valor mínimo de {formatBRL(systemParams.valorMinimoPorCartao)} por cartão, exceto quando
              o restante após os cupons for inferior a esse valor.
            </p>

            <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
              {loggedInCustomer.cartoes.length === 0 && (
                <p style={{ color: 'var(--color-muted-foreground)' }}>Nenhum cartão cadastrado.</p>
              )}

              {loggedInCustomer.cartoes.map((cartao) => (
                <div key={cartao.id} className="checkout-option">
                  <label className="row" style={{ marginBottom: 0, flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={selectedCardIds.includes(cartao.id)}
                      onChange={() => toggleCard(cartao.id)}
                    />
                    <span>
                      <strong>
                        {cartao.bandeira} •••• {lastDigits(cartao.numero)}
                        {cartao.preferencial && ' · preferencial'}
                      </strong>
                      <span className="checkout-option__detail">{cartao.nomeTitular}</span>
                    </span>
                  </label>

                  {selectedCardIds.includes(cartao.id) && (
                    <div className="row" style={{ marginLeft: 'auto' }}>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Valor neste cartão"
                        value={cardValues[cartao.id] ?? ''}
                        style={{ maxWidth: 170, marginBottom: 0 }}
                        onChange={(e) =>
                          setCardValues((prev) => ({ ...prev, [cartao.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => preencherRestanteNoCartao(cartao.id)}
                      >
                        Restante
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {!formCartaoAberto ? (
              <button
                className="btn-outline"
                onClick={() => setFormCartaoAberto(true)}
                style={{ marginTop: 'var(--space-4)' }}
              >
                Cadastrar novo cartão
              </button>
            ) : (
              <form onSubmit={handleAddCard} className="checkout-subcard">
                <p className="eyebrow tracking-luxe">Novo cartão</p>
                <CardForm value={novoCartao} onChange={setNovoCartao} />
                <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                  <button type="submit" className="btn-outline">
                    Salvar cartão no perfil e usar
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setFormCartaoAberto(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* RN0037 / RN0038 - simulação do retorno da operadora */}
            <label
              className="row"
              style={{ marginTop: 'var(--space-5)', marginBottom: 0, width: 'auto' }}
            >
              <input
                type="checkbox"
                checked={simularRecusa}
                onChange={(e) => setSimularRecusa(e.target.checked)}
              />
              Simular recusa da operadora de cartão (demonstra o fluxo REPROVADA)
            </label>
          </section>
        </div>

        <aside className="card checkout-summary">
          <h2>Resumo do pedido</h2>

          <ul className="checkout-summary__items">
            {itens.map((item) => (
              <li key={item.product.id}>
                <span className="checkout-option__detail">
                  {item.quantidade}× {item.product.nome}
                </span>
                <span>{formatBRL(item.product.preco * item.quantidade)}</span>
              </li>
            ))}
          </ul>

          <hr />

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">Subtotal</span>
            <span>{formatBRL(subtotal)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Frete</span>
            <span>{enderecoSelecionado ? formatBRL(valorFrete) : 'selecione o endereço'}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Cupons</span>
            <span style={{ color: 'var(--color-teal)' }}>-{formatBRL(Math.min(totalCupons, total))}</span>
          </div>

          <hr />

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Total da compra</span>
            <span>{formatBRL(total)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span>A pagar no cartão</span>
            <span className="price" style={{ fontSize: '1.2rem' }}>
              {formatBRL(restante)}
            </span>
          </div>

          <Feedback erros={erros} sucesso={sucesso} />

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!enderecoSelecionado}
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
