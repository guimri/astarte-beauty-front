/* RF0033 a RF0038, RN0023 a RN0025, RN0033 a RN0036.
   Toda a compra é validada e registrada no backend: frete (RF0034), regras de
   cupons (RN0033/RN0036) e de cartões (RN0034/RN0035). Esta tela só monta o
   pedido e mostra as mensagens que a API devolver. */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSessionController } from '../../controllers/useSessionController'
import { useCartController } from '../../controllers/useCartController'
import { useAppStore } from '../../controllers/AppStoreContext'
import AddressForm from '../components/AddressForm'
import CardForm from '../components/CardForm'
import { createEmptyAddress, createEmptyCard, validateAddress, validateCreditCard } from '../../models/CustomerModel'
import Feedback from '../components/Feedback'
import type { Address, CreditCard } from '../../models/types'
import { BANDEIRAS } from '../../models/DomainData'
import { calculateCupomChange, calculateCuponsTotal, calculateRemainingAfterCupons } from '../../models/PaymentModel'
import { mensagemDoErro } from '../../api/http'
import { toAddressPayload, toCardPayload } from '../../api/profileApi'
import {
  ordersApi,
  shippingApi,
  toOrderStatus,
  type CardAllocationPayload,
  type RemoteOrder,
  type ShippingQuote,
} from '../../api/ordersApi'
import { formatBRL, lastDigits } from '../../utils/masks'
import '../components/Checkout.css'

const VALOR_MINIMO_POR_CARTAO = 10 // RN0034
const NOVO_ENDERECO = 'novo'

type NovoCartao = { card: CreditCard; incorporar: boolean }

function Checkout() {
  const { loggedInCustomer, refreshProfile } = useSessionController()
  const { itens, total: subtotal, loadCart } = useCartController()
  const { refreshProducts } = useAppStore()

  /* RF0035 - endereço do perfil ou novo endereço */
  const [enderecoSelecionado, setEnderecoSelecionado] = useState('')
  const [novoEndereco, setNovoEndereco] = useState<Address>(createEmptyAddress(['ENTREGA']))
  const [novoEnderecoConfirmado, setNovoEnderecoConfirmado] = useState<Address | null>(null)
  const [incorporarEndereco, setIncorporarEndereco] = useState(true)
  const [formEnderecoAberto, setFormEnderecoAberto] = useState(false)

  /* RF0034 */
  const [frete, setFrete] = useState<ShippingQuote | null>(null)
  const [erroFrete, setErroFrete] = useState('')

  /* RF0036 - cartões do perfil e novos cartões desta compra */
  const [novoCartao, setNovoCartao] = useState<CreditCard>(createEmptyCard())
  const [incorporarCartao, setIncorporarCartao] = useState(true)
  const [formCartaoAberto, setFormCartaoAberto] = useState(false)
  const [novosCartoes, setNovosCartoes] = useState<NovoCartao[]>([])
  const [cartoesSelecionados, setCartoesSelecionados] = useState<string[]>([])
  const [valoresCartao, setValoresCartao] = useState<Record<string, string>>({})

  /* RF0037 */
  const [cuponsSelecionados, setCuponsSelecionados] = useState<string[]>([])

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [pedidoConfirmado, setPedidoConfirmado] = useState<RemoteOrder | null>(null)

  /* endereços, cartões e cupons sempre atualizados com o backend ao abrir o checkout */
  useEffect(() => {
    refreshProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* RF0034 - o frete é recalculado no backend sempre que o endereço muda */
  const cepParaFrete =
    enderecoSelecionado === NOVO_ENDERECO ? (novoEnderecoConfirmado?.cep ?? null) : null
  useEffect(() => {
    if (!loggedInCustomer || !enderecoSelecionado || itens.length === 0) {
      return
    }
    if (enderecoSelecionado === NOVO_ENDERECO && !cepParaFrete) {
      return
    }

    let ativo = true
    const consulta =
      enderecoSelecionado === NOVO_ENDERECO
        ? shippingApi.porCep(loggedInCustomer.id, cepParaFrete!)
        : shippingApi.porEndereco(loggedInCustomer.id, enderecoSelecionado)

    consulta
      .then((cotacao) => {
        if (ativo) {
          setFrete(cotacao)
          setErroFrete('')
        }
      })
      .catch((erro) => {
        if (ativo) {
          setFrete(null)
          setErroFrete(mensagemDoErro(erro))
        }
      })

    return () => {
      ativo = false
    }
  }, [loggedInCustomer, enderecoSelecionado, cepParaFrete, itens])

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

  /* RF0038 - confirmação do pedido registrado */
  if (pedidoConfirmado) {
    return (
      <div className="page" style={{ maxWidth: 720 }}>
        <p className="eyebrow tracking-luxe">Compra finalizada</p>
        <h1>
          Pedido <span data-cy="pedido-numero">{pedidoConfirmado.numero}</span>
        </h1>

        <div className="card" style={{ maxWidth: 'none' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">Status</span>
            <span className="status-badge tracking-luxe" data-cy="pedido-status">
              {toOrderStatus(pedidoConfirmado.status)}
            </span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-3)' }}>
            <span className="eyebrow">Subtotal</span>
            <span>{formatBRL(pedidoConfirmado.subtotal)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Frete</span>
            <span data-cy="pedido-frete">{formatBRL(pedidoConfirmado.frete)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span>Total</span>
            <span className="price" data-cy="pedido-total">{formatBRL(pedidoConfirmado.total)}</span>
          </div>

          <hr />

          <p className="eyebrow tracking-luxe">Pagamento</p>
          <ul style={{ fontSize: '0.9rem' }} data-cy="pedido-pagamentos">
            {pedidoConfirmado.cupons.map((cupom) => (
              <li key={cupom.cupomId}>
                Cupom {cupom.tipo === 'TROCA' ? 'de troca' : 'promocional'} {cupom.codigo} —{' '}
                {formatBRL(cupom.valor)}
              </li>
            ))}
            {pedidoConfirmado.cartoes.map((cartao, index) => (
              <li key={`${cartao.ultimosDigitos}-${index}`}>
                Cartão •••• {cartao.ultimosDigitos} — {formatBRL(cartao.valor)}
              </li>
            ))}
          </ul>

          <p style={{ fontSize: '0.9rem' }}>
            Entrega: {pedidoConfirmado.enderecoEntrega.nomeEndereco} —{' '}
            {pedidoConfirmado.enderecoEntrega.tipoLogradouro} {pedidoConfirmado.enderecoEntrega.logradouro},{' '}
            {pedidoConfirmado.enderecoEntrega.numero}, {pedidoConfirmado.enderecoEntrega.cidade}/
            {pedidoConfirmado.enderecoEntrega.estado}
          </p>

          {/* RN0036 - cupom de troca gerado com o excedente dos cupons */}
          {pedidoConfirmado.cupomTrocaGerado && (
            <div className="checkout-subcard" data-cy="pedido-cupom-troca">
              <p className="eyebrow tracking-luxe">Cupom de troca gerado</p>
              <p style={{ margin: 0 }}>
                Os cupons utilizados superaram o valor da compra. Um novo cupom de troca{' '}
                <strong data-cy="pedido-cupom-troca-codigo">{pedidoConfirmado.cupomTrocaGerado.codigo}</strong>{' '}
                no valor de{' '}
                <strong data-cy="pedido-cupom-troca-valor">
                  {formatBRL(pedidoConfirmado.cupomTrocaGerado.valor)}
                </strong>{' '}
                foi adicionado à sua conta.
              </p>
            </div>
          )}
        </div>

        <div className="row" style={{ marginTop: 'var(--space-5)' }}>
          <Link to="/pedidos">
            <button data-cy="pedido-ver-pedidos">Ver meus pedidos</button>
          </Link>
          <Link to="/produtos">
            <button className="btn-outline">Continuar comprando</button>
          </Link>
        </div>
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

  const valorFrete = frete?.valor ?? 0
  const total = Number((subtotal + valorFrete).toFixed(2))

  const cuponsDisponiveis = loggedInCustomer.cupons
  const cuponsEscolhidos = cuponsDisponiveis.filter((cupom) => cuponsSelecionados.includes(cupom.id))
  const totalCupons = calculateCuponsTotal(cuponsEscolhidos)
  const restante = calculateRemainingAfterCupons(total, cuponsEscolhidos)
  const troco = calculateCupomChange(total, cuponsEscolhidos)

  const cartoesDisponiveis: { card: CreditCard; novo?: NovoCartao }[] = [
    ...loggedInCustomer.cartoes.map((card) => ({ card })),
    ...novosCartoes.map((novo) => ({ card: novo.card, novo })),
  ]

  function limparMensagens() {
    setErros([])
    setSucesso('')
  }

  function selecionarEndereco(id: string) {
    limparMensagens()
    setFrete(null)
    setEnderecoSelecionado(id)
  }

  /* RN0023 - o novo endereço precisa estar completo antes de ser usado */
  function usarNovoEndereco(event: React.FormEvent) {
    event.preventDefault()
    limparMensagens()

    const pendentes = validateAddress(novoEndereco)
    if (pendentes.length > 0) {
      setErros([`Campos obrigatórios pendentes: ${pendentes.join(', ')}.`])
      return
    }

    setNovoEnderecoConfirmado({ ...novoEndereco, tipos: ['ENTREGA'] })
    setFormEnderecoAberto(false)
    selecionarEndereco(NOVO_ENDERECO)
  }

  /* RN0024/RN0025 - o novo cartão precisa estar completo e com bandeira registrada */
  function usarNovoCartao(event: React.FormEvent) {
    event.preventDefault()
    limparMensagens()

    const pendentes = validateCreditCard(novoCartao, BANDEIRAS)
    if (pendentes.length > 0) {
      setErros([`Campos obrigatórios pendentes: ${pendentes.join(', ')}.`])
      return
    }

    setNovosCartoes((prev) => [...prev, { card: novoCartao, incorporar: incorporarCartao }])
    setCartoesSelecionados((prev) => [...prev, novoCartao.id])
    setNovoCartao(createEmptyCard())
    setIncorporarCartao(true)
    setFormCartaoAberto(false)
  }

  function alternarCartao(cardId: string) {
    setCartoesSelecionados((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    )
  }

  function alternarCupom(cupomId: string) {
    setCuponsSelecionados((prev) =>
      prev.includes(cupomId) ? prev.filter((id) => id !== cupomId) : [...prev, cupomId]
    )
  }

  function preencherRestanteNoCartao(cardId: string) {
    const outros = cartoesSelecionados
      .filter((id) => id !== cardId)
      .reduce((soma, id) => soma + Number(valoresCartao[id] ?? 0), 0)

    setValoresCartao((prev) => ({
      ...prev,
      [cardId]: Math.max(0, Number((restante - outros).toFixed(2))).toString(),
    }))
  }

  /* RF0038 - finaliza a compra; o pedido nasce EM PROCESSAMENTO */
  async function handleConfirm() {
    limparMensagens()

    const alocacoesCartao: CardAllocationPayload[] = cartoesSelecionados.map((cardId) => {
      const valor = Number(valoresCartao[cardId] ?? 0)
      const novo = novosCartoes.find((item) => item.card.id === cardId)
      return novo
        ? { novoCartao: toCardPayload(novo.card), incorporarAoPerfil: novo.incorporar, valor }
        : { cartaoId: cardId, valor }
    })

    const usandoNovoEndereco = enderecoSelecionado === NOVO_ENDERECO && novoEnderecoConfirmado

    setEnviando(true)
    try {
      const pedido = await ordersApi.finalizar(loggedInCustomer!.id, {
        ...(usandoNovoEndereco
          ? {
              novoEndereco: toAddressPayload(novoEnderecoConfirmado),
              incorporarEnderecoAoPerfil: incorporarEndereco,
            }
          : { enderecoId: enderecoSelecionado }),
        cupomIds: cuponsSelecionados,
        alocacoesCartao,
      })

      setPedidoConfirmado(pedido)
      await Promise.all([loadCart(), refreshProfile(), refreshProducts()])
    } catch (erro) {
      setErros([mensagemDoErro(erro)])
      /* RN0032 / RN0044 - o carrinho pode ter mudado (estoque ou expiração) */
      await loadCart()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="page">
      <h1>Checkout</h1>

      <div className="checkout-layout">
        <div className="stack" style={{ gap: 'var(--space-7)' }}>
          <section>
            <h2>1. Endereço de entrega</h2>

            <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
              {enderecosEntrega.length === 0 && !novoEnderecoConfirmado && (
                <p style={{ color: 'var(--color-muted-foreground)' }}>
                  Você ainda não tem endereços de entrega cadastrados.
                </p>
              )}

              {enderecosEntrega.map((endereco) => (
                <label key={endereco.id} className="checkout-option" data-cy={`checkout-endereco-${endereco.id}`}>
                  <input
                    type="radio"
                    name="endereco"
                    checked={enderecoSelecionado === endereco.id}
                    onChange={() => selecionarEndereco(endereco.id)}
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

              {novoEnderecoConfirmado && (
                <label className="checkout-option" data-cy="checkout-endereco-novo">
                  <input
                    type="radio"
                    name="endereco"
                    checked={enderecoSelecionado === NOVO_ENDERECO}
                    onChange={() => selecionarEndereco(NOVO_ENDERECO)}
                  />
                  <span>
                    <strong>{novoEnderecoConfirmado.nomeEndereco} (novo)</strong>
                    <span className="checkout-option__detail">
                      {novoEnderecoConfirmado.tipoLogradouro} {novoEnderecoConfirmado.logradouro},{' '}
                      {novoEnderecoConfirmado.numero} — {novoEnderecoConfirmado.cidade}/
                      {novoEnderecoConfirmado.estado} — CEP {novoEnderecoConfirmado.cep} ·{' '}
                      {incorporarEndereco ? 'será incorporado ao perfil' : 'somente nesta compra'}
                    </span>
                  </span>
                </label>
              )}
            </div>

            {!formEnderecoAberto ? (
              <button
                className="btn-outline"
                onClick={() => setFormEnderecoAberto(true)}
                style={{ marginTop: 'var(--space-4)' }}
                data-cy="checkout-novo-endereco"
              >
                Cadastrar novo endereço
              </button>
            ) : (
              <form onSubmit={usarNovoEndereco} className="checkout-subcard" data-cy="checkout-form-endereco">
                <p className="eyebrow tracking-luxe">Novo endereço</p>
                <AddressForm value={novoEndereco} onChange={setNovoEndereco} />

                {/* RF0035 - possibilidade de incorporar o novo endereço ao perfil */}
                <label className="row" style={{ marginTop: 'var(--space-4)', marginBottom: 0, width: 'auto' }}>
                  <input
                    type="checkbox"
                    data-cy="checkout-incorporar-endereco"
                    checked={incorporarEndereco}
                    onChange={(e) => setIncorporarEndereco(e.target.checked)}
                  />
                  Incorporar este endereço ao meu perfil
                </label>

                <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                  <button type="submit" className="btn-outline" data-cy="checkout-usar-endereco">
                    Usar este endereço
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setFormEnderecoAberto(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* RF0034 - resultado do cálculo de frete feito no backend */}
            {frete && (
              <div className="card" style={{ marginTop: 'var(--space-4)', maxWidth: 'none' }} data-cy="checkout-frete">
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div>
                    <p className="eyebrow tracking-luxe">Frete calculado</p>
                    <p style={{ margin: 0 }}>
                      {frete.regiao} · {frete.pesoKg.toFixed(2).replace('.', ',')} kg · entrega em até{' '}
                      {frete.prazoDias} dia(s) úteis
                    </p>
                  </div>
                  <p className="price" style={{ margin: 0 }} data-cy="checkout-frete-valor">
                    {formatBRL(frete.valor)}
                  </p>
                </div>
              </div>
            )}
            {erroFrete && <Feedback erros={[erroFrete]} />}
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
                <label key={cupom.id} className="checkout-option" data-cy={`checkout-cupom-${cupom.codigo}`}>
                  <input
                    type="checkbox"
                    checked={cuponsSelecionados.includes(cupom.id)}
                    onChange={() => alternarCupom(cupom.id)}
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
              <p className="eyebrow" style={{ marginTop: 'var(--space-3)', color: 'var(--color-amber)' }} data-cy="checkout-aviso-troco">
                Os cupons selecionados superam o valor da compra em {formatBRL(troco)}. Um novo cupom
                de troca com essa diferença será gerado.
              </p>
            )}
          </section>

          <section>
            <h2>3. Pagamento</h2>
            <p className="eyebrow">
              Valor mínimo de {formatBRL(VALOR_MINIMO_POR_CARTAO)} por cartão, exceto quando o restante
              após os cupons for inferior a esse valor.
            </p>

            <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
              {cartoesDisponiveis.length === 0 && (
                <p style={{ color: 'var(--color-muted-foreground)' }}>Nenhum cartão cadastrado.</p>
              )}

              {cartoesDisponiveis.map(({ card, novo }) => (
                <div key={card.id} className="checkout-option" data-cy={`checkout-cartao-${lastDigits(card.numero)}`}>
                  <label className="row" style={{ marginBottom: 0, flex: 1 }}>
                    <input
                      type="checkbox"
                      data-cy="checkout-cartao-selecionar"
                      checked={cartoesSelecionados.includes(card.id)}
                      onChange={() => alternarCartao(card.id)}
                    />
                    <span>
                      <strong>
                        {card.bandeira} •••• {lastDigits(card.numero)}
                        {card.preferencial && !novo && ' · preferencial'}
                      </strong>
                      <span className="checkout-option__detail">
                        {card.nomeTitular}
                        {novo && (novo.incorporar ? ' · novo, será incorporado ao perfil' : ' · novo, somente nesta compra')}
                      </span>
                    </span>
                  </label>

                  {cartoesSelecionados.includes(card.id) && (
                    <div className="row" style={{ marginLeft: 'auto' }}>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Valor neste cartão"
                        data-cy="checkout-cartao-valor"
                        value={valoresCartao[card.id] ?? ''}
                        style={{ maxWidth: 170, marginBottom: 0 }}
                        onChange={(e) => setValoresCartao((prev) => ({ ...prev, [card.id]: e.target.value }))}
                      />
                      <button
                        type="button"
                        className="btn-ghost"
                        data-cy="checkout-cartao-restante"
                        onClick={() => preencherRestanteNoCartao(card.id)}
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
                data-cy="checkout-novo-cartao"
              >
                Cadastrar novo cartão
              </button>
            ) : (
              <form onSubmit={usarNovoCartao} className="checkout-subcard" data-cy="checkout-form-cartao">
                <p className="eyebrow tracking-luxe">Novo cartão</p>
                <CardForm value={novoCartao} onChange={setNovoCartao} />

                {/* RF0036 - possibilidade de incorporar o novo cartão ao perfil */}
                <label className="row" style={{ marginTop: 'var(--space-3)', marginBottom: 0, width: 'auto' }}>
                  <input
                    type="checkbox"
                    data-cy="checkout-incorporar-cartao"
                    checked={incorporarCartao}
                    onChange={(e) => setIncorporarCartao(e.target.checked)}
                  />
                  Incorporar este cartão ao meu perfil
                </label>

                <div className="row" style={{ marginTop: 'var(--space-4)' }}>
                  <button type="submit" className="btn-outline" data-cy="checkout-usar-cartao">
                    Usar este cartão
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setFormCartaoAberto(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}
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
            <span data-cy="checkout-subtotal">{formatBRL(subtotal)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Frete</span>
            <span>{frete ? formatBRL(valorFrete) : 'selecione o endereço'}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Cupons</span>
            <span style={{ color: 'var(--color-teal)' }}>-{formatBRL(Math.min(totalCupons, total))}</span>
          </div>

          <hr />

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Total da compra</span>
            <span data-cy="checkout-total">{formatBRL(total)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span>A pagar no cartão</span>
            <span className="price" style={{ fontSize: '1.2rem' }} data-cy="checkout-restante">
              {formatBRL(restante)}
            </span>
          </div>

          <Feedback erros={erros} sucesso={sucesso} />

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!frete || enviando}
            style={{ width: '100%', marginTop: 'var(--space-5)' }}
            data-cy="checkout-concluir"
          >
            {enviando ? 'Finalizando...' : 'Concluir pedido'}
          </button>
        </aside>
      </div>
    </div>
  )
}

export default Checkout
