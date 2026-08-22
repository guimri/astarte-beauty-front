import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import type { Product } from '../types'

type ProductCardProps = {
    product: Product
}

function ProductCard({ product }: ProductCardProps) {

    const { addToCart } = useApp()

    return (
        <div>
            <Link to={`/produtos/${product.id}`}>{product.nome}</Link>
            <p>R$ {product.preco.toFixed(2)}</p>
            <button onClick={() => addToCart(product, 1)}>Adicionar ao carrinho</button>
        </div>
    )
}

export default ProductCard