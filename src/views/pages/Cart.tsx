/* RF0031, RF0032, RN0031, RF0033 (início da compra a partir do carrinho),
   RN0032, RN0044, RN0045, RNF0042. */

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCartController } from '../../controllers/useCartController'
import { useSessionController } from '../../controllers/useSessionController'
import AstarteMark from '../components/AstarteMark'
import Feedback from '../components/Feedback'
import { formatBRL, formatDateTime } from '../../utils/masks'
import '../components/Cart.css'

const MOTIVO: Record<string, string> = {
  EXPIRADO: 'prazo de reserva expirado',
  'SEM ESTOQUE': 'ficou indisponível no estoque',
  'ESTOQUE REDUZIDO': 'quantidade reduzida pelo estoque',
}

function Cart() {
  const {
    itens,
    total,
    removidos,
    minutosParaExpirar,
    compraBloqueada,
    updateQuantity,
    removeFromCart,
    readicionarItem,
    dispensarRemovidos,
    loadCart,
  } = useCartController()
  const { loggedInCustomer } = useSessionController()
  const navigate = useNavigate()

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [avisos, setAvisos] = useState<string[]>([])
  const [processando, setProcessando] = useState(false)

  /* RN0032 / RN0044 - ao abrir o carrinho a API aplica expiração e mudanças de estoque.
     Só substitui os avisos quando há algo novo: uma releitura sem mudanças não
     apaga o aviso que o cliente ainda não viu. */
  useEffect(() => {
    loadCart().then((novos) => {
      if (novos.length > 0) {
        setAvisos(novos)
      }
    })
  }, [loadCart])

  async function executar(acao: () => Promise<{ erros: string[]; ok: boolean; mensagem?: string }>) {
    setProcessando(true)
    const resultado = await acao()
    setErros(resultado.erros)
    setSucesso(resultado.ok ? (resultado.mensagem ?? '') : '')
    setProcessando(false)
  }

  /* RF0033 - a compra é iniciada a partir do carrinho */
  function handleCheckout() {
    navigate(loggedInCustomer ? '/checkout' : '/entrar')
  }

  if (!loggedInCustomer) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Carrinho</h1>
        <p>Entre na sua conta para ver e montar o seu carrinho.</p>
        <Link to="/entrar">
          <button style={{ marginTop: 'var(--space-4)' }}>Acessar minha conta</button>
        </Link>
      </div>
    )
  }

  if (itens.length === 0 && removidos.length === 0) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Carrinho</h1>
        <Feedback erros={avisos} />
        <p data-cy="carrinho-vazio">Seu carrinho está vazio.</p>
        <Link to="/produtos">
          <button style={{ marginTop: 'var(--space-4)' }}>Explorar catálogo</button>
        </Link>
      </div>
    )
  }

  return (
    <div className="page">
      <h1>Carrinho</h1>

      {/* RN0044 - prazo de bloqueio dos itens reservados */}
      {minutosParaExpirar != null && (
        <p className="eyebrow tracking-luxe" style={{ color: 'var(--color-amber)' }} data-cy="carrinho-expira">
          Itens reservados por mais {minutosParaExpirar} minuto(s)
        </p>
      )}

      {/* RN0032 - mudanças de disponibilidade desde a adição */}
      {avisos.length > 0 && (
        <div data-cy="carrinho-avisos">
          <Feedback erros={avisos} />
        </div>
      )}

      <div className="cart-layout">
        <div>
          {itens.length === 0 && (
            <p style={{ color: 'var(--color-muted-foreground)' }}>Nenhum item reservado no carrinho.</p>
          )}

          <ul className="cart-list">
            {itens.map((item) => (
              <li key={item.product.id} className="cart-item" data-cy={`carrinho-item-${item.product.id}`}>
                <div className="cart-item__image">
                  {item.product.imagem ? (
                    <img src={item.product.imagem} alt={item.product.nome} />
                  ) : (
                    <AstarteMark size={22} color="var(--color-border)" />
                  )}
                </div>

                <div className="cart-item__info">
                  <p className="eyebrow tracking-luxe">{item.product.marca}</p>
                  <Link to={`/produtos/${item.product.id}`} className="cart-item__name">
                    {item.product.nome}
                  </Link>
                  <p className="eyebrow" style={{ marginTop: 'var(--space-1)' }}>
                    {formatBRL(item.product.preco)} / un.
                  </p>

                  <div className="row" style={{ marginTop: 'var(--space-3)' }}>
                    <div className="product-detail__stepper">
                      <button
                        type="button"
                        className="btn-ghost"
                        disabled={item.quantidade <= 1 || processando}
                        onClick={() => executar(() => updateQuantity(item.product.id, item.quantidade - 1))}
                        aria-label="Diminuir"
                        data-cy="carrinho-diminuir"
                      >
                        <Minus size={14} />
                      </button>
                      <span data-cy="carrinho-quantidade">{item.quantidade}</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        disabled={processando}
                        onClick={() => executar(() => updateQuantity(item.product.id, item.quantidade + 1))}
                        aria-label="Aumentar"
                        data-cy="carrinho-aumentar"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn-ghost cart-item__remove"
                      disabled={processando}
                      onClick={() => executar(() => removeFromCart(item.product.id))}
                      data-cy="carrinho-remover"
                    >
                      <Trash2 size={14} /> Remover
                    </button>
                  </div>
                </div>

                <p className="price" data-cy="carrinho-item-subtotal">
                  {formatBRL(item.product.preco * item.quantidade)}
                </p>
              </li>
            ))}
          </ul>

          {/* RNF0042 - itens retirados do carrinho continuam listados */}
          {removidos.length > 0 && (
            <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }} data-cy="carrinho-removidos">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <p className="eyebrow tracking-luxe">Itens retirados do carrinho</p>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-muted-foreground)' }}>
                    Estes itens foram desbloqueados. Para comprá-los, adicione-os novamente ao carrinho.
                  </p>
                </div>
                <button
                  className="btn-ghost"
                  disabled={processando}
                  onClick={() => executar(dispensarRemovidos)}
                  data-cy="carrinho-dispensar"
                >
                  Dispensar
                </button>
              </div>

              <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
                {removidos.map((item, index) => (
                  <div
                    key={`${item.product.id}-${index}`}
                    className="row"
                    style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
                    data-cy={`carrinho-removido-${item.product.id}`}
                  >
                    <span>
                      <strong>{item.product.nome}</strong>
                      <span className="checkout-option__detail">
                        {item.quantidade} un. · {MOTIVO[item.motivo] ?? item.motivo} · {formatDateTime(item.data)}
                      </span>
                    </span>
                    <button
                      className="btn-outline"
                      disabled={processando}
                      onClick={() => executar(() => readicionarItem(item.product.id, item.product.nome, item.quantidade))}
                      data-cy="carrinho-readicionar"
                    >
                      Adicionar novamente
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="card cart-summary">
          <h2>Resumo</h2>
          <hr />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">Subtotal</span>
            <span data-cy="carrinho-subtotal">{formatBRL(total)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Frete</span>
            <span className="eyebrow">calculado no checkout</span>
          </div>

          <Feedback erros={erros} sucesso={sucesso} />

          <button
            onClick={handleCheckout}
            disabled={processando || itens.length === 0 || compraBloqueada}
            style={{ width: '100%', marginTop: 'var(--space-5)' }}
            data-cy="carrinho-finalizar"
          >
            Finalizar compra
          </button>

          {compraBloqueada && (
            <p className="eyebrow" style={{ marginTop: 'var(--space-2)' }} data-cy="carrinho-compra-bloqueada">
              Adicione novamente ou dispense os itens retirados para liberar a compra.
            </p>
          )}

          <Link to="/produtos">
            <button
              type="button"
              className="btn-ghost"
              style={{ width: '100%', marginTop: 'var(--space-2)' }}
            >
              Continuar comprando
            </button>
          </Link>
        </aside>
      </div>
    </div>
  )
}

export default Cart
