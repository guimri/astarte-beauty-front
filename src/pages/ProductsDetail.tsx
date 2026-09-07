import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Minus, Plus } from 'lucide-react'
import { products } from '../models/ProductsData'
import { useApp } from '../controllers/AppController'
import AstarteMark from '../views/components/AstarteMark'
import '../views/components/ProductsDetail.css'

function ProductsDetail() {
  const { id } = useParams()
  const { addToCart } = useApp()
  const navigate = useNavigate()
  const [quantidade, setQuantidade] = useState(1)

  const product = products.find((p) => p.id === id)

  if (!product) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h2>Produto não encontrado</h2>
        <Link to="/produtos">Voltar ao catálogo</Link>
      </div>
    )
  }

  function handleAdd(irParaCarrinho = false) {
    addToCart(product!, quantidade)
    if (irParaCarrinho) {
      navigate('/carrinho')
    }
  }

  return (
    <div className="page">
      <nav className="eyebrow">
        <Link to="/">Início</Link> / <Link to="/produtos">Catálogo</Link> / {product.nome}
      </nav>

      <div className="product-detail__layout">
        <div className="product-detail__image-wrap">
          {product.imagem ? (
            <img src={product.imagem} alt={product.nome} className="product-detail__image" />
          ) : (
            <AstarteMark size={48} color="var(--color-border)" />
          )}
        </div>

        <div>
          <p className="eyebrow tracking-luxe">{product.marca}</p>
          <h1 style={{ marginTop: 'var(--space-2)' }}>{product.nome}</h1>
          <p className="status-badge" style={{ marginTop: 'var(--space-2)' }}>
            {product.categoria}
          </p>

          <p className="price" style={{ fontSize: '1.8rem', marginTop: 'var(--space-4)' }}>
            R$ {product.preco.toFixed(2)}
          </p>

          <hr />

          {product.estoque > 0 ? (
            <p style={{ color: 'var(--color-teal, #3c787e)' }}>
              {product.estoque} unidades em estoque
            </p>
          ) : (
            <p className="error-text">Produto esgotado</p>
          )}

          <div className="row" style={{ marginTop: 'var(--space-4)' }}>
            <div className="product-detail__stepper">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                aria-label="Diminuir"
              >
                <Minus size={14} />
              </button>
              <span>{quantidade}</span>
              <button
                type="button"
                className="btn-ghost"
                disabled={quantidade >= product.estoque}
                onClick={() => setQuantidade((q) => Math.min(product.estoque, q + 1))}
                aria-label="Aumentar"
              >
                <Plus size={14} />
              </button>
            </div>

            <button onClick={() => handleAdd(false)} disabled={product.estoque === 0}>
              Adicionar ao carrinho
            </button>
            <button
              className="btn-outline"
              onClick={() => handleAdd(true)}
              disabled={product.estoque === 0}
            >
              Comprar agora
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductsDetail