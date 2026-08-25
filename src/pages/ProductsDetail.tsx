import { useParams } from "react-router-dom"
import { products } from "../models/ProductsData"
import { useApp } from "../controllers/AppController"


function ProductsDetail() {
    const { id } = useParams()
    const { addToCart } = useApp()

    const product = products.find((p) => p.id === id)

    if (!product) {
        return (
            <div className="page">
                <p>Produto não encontrado</p>
            </div>
        )
    }

    return (
        <div className="page">
            <span className="eyebrow">{product.categoria}</span>
            <h2>{product.nome}</h2>

            <div className="card" style={{ maxWidth: 420 }}>
                <p>Marca: {product.marca}</p>
                <p className="price" style={{ fontSize: '1.4rem' }}>
                    R$ {product.preco.toFixed(2)}
                </p>
                <p>Estoque disponível: {product.estoque}</p>
                <button onClick={() => addToCart(product, 1)}>Adicionar ao carrinho</button>
            </div>
        </div>
    )
}

export default ProductsDetail