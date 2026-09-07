import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../controllers/AppController'
import AstarteMark from '../views/components/AstarteMark'
import '../views/components/Cart.css'

function Cart() {
  const { cart, updateCartQuantity, removeFromCart, loggedInCustomer } = useApp()
  const navigate = useNavigate()

  const total = cart.reduce(
    (soma, item) => soma + item.product.preco * item.quantidade,
    0
  )

  function handleCheckout() {
    if (!loggedInCustomer) {
      navigate('/entrar')
      return
    }
    navigate('/checkout')
  }

  if (cart.length === 0) {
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

      <div className="cart-layout">
        <ul className="cart-list">
          {cart.map((item) => (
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
                  R$ {item.product.preco.toFixed(2)} / un.
                </p>

                <div className="row" style={{ marginTop: 'var(--space-3)' }}>
                  <div className="product-detail__stepper">
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => updateCartQuantity(item.product.id, item.quantidade - 1)}
                      aria-label="Diminuir"
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantidade}</span>
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={item.quantidade >= item.product.estoque}
                      onClick={() => updateCartQuantity(item.product.id, item.quantidade + 1)}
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

              <p className="price">R$ {(item.product.preco * item.quantidade).toFixed(2)}</p>
            </li>
          ))}
        </ul>

        <aside className="card cart-summary">
          <h2>Resumo</h2>
          <hr />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">Subtotal</span>
            <span>R$ {total.toFixed(2)}</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
            <span className="eyebrow">Frete</span>
            <span className="eyebrow">calculado no checkout</span>
          </div>
          <hr />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Total</span>
            <span className="price" style={{ fontSize: '1.2rem' }}>
              R$ {total.toFixed(2)}
            </span>
          </div>

          <button onClick={handleCheckout} style={{ width: '100%', marginTop: 'var(--space-5)' }}>
            Finalizar compra
          </button>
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