/* RF0031, RF0032, RN0031, RN0044, RN0045, RNF0042. */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCartController } from '../../controllers/useCartController'
import { useSessionController } from '../../controllers/useSessionController'
import AstarteMark from '../components/AstarteMark'
import Feedback from '../components/Feedback'
import { formatBRL } from '../../utils/masks'
import '../components/Cart.css'

function Cart() {
  const {
    itens,
    removidos,
    total,
    minutosParaExpirar,
    updateQuantity,
    removeFromCart,
    restoreRemovedItem,
    dismissRemoved,
    syncWithStock,
  } = useCartController()
  const { loggedInCustomer } = useSessionController()
  const navigate = useNavigate()

  const [erros, setErros] = useState<string[]>([])

  /* RNF0042 - havendo itens removidos, a compra fica bloqueada até que o
     cliente decida adicioná-los novamente ou dispensá-los. */
  const compraBloqueada = removidos.length > 0

  function handleQuantidade(productId: string, quantidade: number) {
    setErros(updateQuantity(productId, quantidade).erros)
  }

  function handleCheckout() {
    const avisos = syncWithStock()

    if (avisos.length > 0) {
      setErros(avisos)
      return
    }

    if (!loggedInCustomer) {
      navigate('/entrar')
      return
    }

    navigate('/checkout')
  }

  if (itens.length === 0 && removidos.length === 0) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Carrinho</h1>
        <p>Seu carrinho está vazio.</p>
        <Link to="/produtos">
          <button style={{ marginTop: 'var(--space-4)' }}>Explorar catálogo</button>
        </Link>
      </div>
    )
  }

  return (
    <div className="page">
      <h1>Carrinho</h1>

      {minutosParaExpirar != null && (
        <p className="eyebrow tracking-luxe" style={{ color: 'var(--color-amber)' }}>
          Reserva dos itens válida por mais {minutosParaExpirar} minuto(s)
        </p>
      )}

      <div className="cart-layout">
        <div>
          <ul className="cart-list">
            {itens.map((item) => (
              <li key={item.product.id} className="cart-item">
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
                        disabled={item.quantidade <= 1}
                        onClick={() => handleQuantidade(item.product.id, item.quantidade - 1)}
                        aria-label="Diminuir"
                      >
                        <Minus size={14} />
                      </button>
                      <span>{item.quantidade}</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => handleQuantidade(item.product.id, item.quantidade + 1)}
                        aria-label="Aumentar"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn-ghost cart-item__remove"
                      onClick={() => removeFromCart(item.product.id)}
                    >
                      <Trash2 size={14} /> Remover
                    </button>
                  </div>
                </div>

                <p className="price">{formatBRL(item.product.preco * item.quantidade)}</p>
              </li>
            ))}
          </ul>

          {/* RNF0042 - itens retirados do carrinho continuam listados */}
          {removidos.length > 0 && (
            <div className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <p className="eyebrow tracking-luxe">Itens retirados do carrinho</p>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-muted-foreground)' }}>
                    Estes itens foram desbloqueados e precisam ser adicionados novamente para
                    prosseguir com a compra.
                  </p>
                </div>
                <button className="btn-ghost" onClick={dismissRemoved}>
                  Dispensar
                </button>
              </div>

              <div className="stack" style={{ marginTop: 'var(--space-4)' }}>
                {removidos.map((item, index) => (
                  <div
                    key={`${item.product.id}-${index}`}
                    className="row"
                    style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
                  >
                    <span>
                      <strong>{item.product.nome}</strong>
                      <span className="checkout-option__detail">
                        {item.quantidade} un. · {item.motivo === 'EXPIRADO' ? 'prazo de reserva expirado' : item.motivo === 'SEM ESTOQUE' ? 'sem estoque' : 'estoque reduzido'}
                      </span>
                    </span>
                    <button
                      className="btn-outline"
                      onClick={() => setErros(restoreRemovedItem(item.product.id, item.quantidade).erros)}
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
            <span>{formatBRL(total)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Frete</span>
            <span className="eyebrow">calculado no checkout</span>
          </div>
          <hr />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Total</span>
            <span className="price" style={{ fontSize: '1.2rem' }}>
              {formatBRL(total)}
            </span>
          </div>

          <Feedback erros={erros} />

          <button
            onClick={handleCheckout}
            disabled={itens.length === 0 || compraBloqueada}
            style={{ width: '100%', marginTop: 'var(--space-5)' }}
          >
            Finalizar compra
          </button>

          {compraBloqueada && (
            <p className="eyebrow" style={{ marginTop: 'var(--space-2)' }}>
              Resolva os itens retirados para liberar a compra.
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
