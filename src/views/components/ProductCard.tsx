import { Link } from 'react-router-dom'
import AstarteMark from './AstarteMark'
import type { Product } from '../../models/types'
import { getAvailableStock } from '../../models/ProductModel'
import { formatBRL } from '../../utils/masks'
import './ProductCard.css'

type ProductCardProps = {
  product: Product
  nota?: string
}

function ProductCard({ product, nota }: ProductCardProps) {
  const disponivel = getAvailableStock(product)

  return (
    <Link
      to={`/produtos/${product.id}`}
      className="product-card"
      aria-label={product.nome}
      data-cy={`produto-card-${product.id}`}
    >
      <div className="product-card__image-wrap">
        {product.imagem ? (
          <img src={product.imagem} alt={product.nome} loading="lazy" className="product-card__image" />
        ) : (
          <div className="product-card__placeholder">
            <AstarteMark size={28} color="var(--color-border)" />
          </div>
        )}

        {disponivel === 0 && <span className="product-card__badge tracking-luxe">Esgotado</span>}
        {!product.ativo && <span className="product-card__badge tracking-luxe">Inativo</span>}
      </div>

      <div className="product-card__info">
        <p className="eyebrow tracking-luxe">{product.marca}</p>
        <h3 className="product-card__name">{product.nome}</h3>
        <p className="product-card__category">{product.categorias.join(' · ')}</p>
        <p className="price">{formatBRL(product.preco)}</p>
        {nota && <p className="eyebrow">{nota}</p>}
      </div>
    </Link>
  )
}

export default ProductCard
