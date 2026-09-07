import { Link } from 'react-router-dom'
import AstarteMark from './AstarteMark'
import type { Product } from '../../models/types'
import './ProductCard.css'

type ProductCardProps = {
    product: Product
}

function ProductCard({ product }: ProductCardProps) {

    return (
        <Link to={`/produtos/${product.id}`} className="product-card" aria-label={product.nome}>
      <div className="product-card__image-wrap">
        {product.imagem ? (
          <img src={product.imagem} alt={product.nome} loading="lazy" className="product-card__image" />
        ) : (
          <div className="product-card__placeholder">
            <AstarteMark size={28} color="var(--color-border)" />
          </div>
        )}

        {product.estoque === 0 && (
          <span className="product-card__badge tracking-luxe">Esgotado</span>
        )}
      </div>

      <div className="product-card__info">
        <p className="eyebrow tracking-luxe">{product.marca}</p>
        <h3 className="product-card__name">{product.nome}</h3>
        <p className="product-card__category">{product.categoria}</p>
        <p className="price">R$ {product.preco.toFixed(2)}</p>
      </div>
    </Link>
  )
}

export default ProductCard