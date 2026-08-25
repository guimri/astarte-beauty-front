import { Link } from 'react-router-dom'
import { useApp } from '../../controllers/AppController'
import type { Product } from '../../models/types'
import './ProductCard.css'

type ProductCardProps = {
    product: Product
}

function ProductCard({ product }: ProductCardProps) {

    const { addToCart } = useApp()

    return (
        <article className='product-card'>
            <Link to={`/produtos/${product.id}`} className='product-card__link'>
                <span className='eyebrow'>{product.categoria}</span>
                <h3>{product.nome}</h3>
            </Link>

            <div className='product_card__footer'>
                <span className='price'>R$ {product.preco.toFixed(2)}</span>
                <button onClick={() => addToCart(product, 1)}>Adicionar</button>
            </div>
        </article>
    )
}

export default ProductCard