/* RF0031, RF0032, RN0031, RF0033 (início da compra a partir do carrinho). */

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
  const { itens, total, updateQuantity, removeFromCart } = useCartController()
  const { loggedInCustomer } = useSessionController()
  const navigate = useNavigate()

  const [erros, setErros] = useState<string[]>([])
  const [processando, setProcessando] = useState(false)

  /* RF0032 / RN0031 - a quantidade é validada contra o estoque disponível no backend */
  async function handleQuantidade(productId: string, quantidade: number) {
    setProcessando(true)
    setErros((await updateQuantity(productId, quantidade)).erros)
    setProcessando(false)
  }

  async function handleRemover(productId: string) {
    setProcessando(true)
    setErros((await removeFromCart(productId)).erros)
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

  if (itens.length === 0) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h1>Carrinho</h1>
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

      <div className="cart-layout">
        <div>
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
                        onClick={() => handleQuantidade(item.product.id, item.quantidade - 1)}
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
                        onClick={() => handleQuantidade(item.product.id, item.quantidade + 1)}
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
                      onClick={() => handleRemover(item.product.id)}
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

          <Feedback erros={erros} />

          <button
            onClick={handleCheckout}
            disabled={processando}
            style={{ width: '100%', marginTop: 'var(--space-5)' }}
            data-cy="carrinho-finalizar"
          >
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
