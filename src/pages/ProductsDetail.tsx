import { useParams } from "react-router-dom"
import { products } from "../models/productsData"
import { useApp } from "../../controllers/AppController"


function ProductsDetail() {
    const {id} = useParams()
    const { addToCart } = useApp()

    const product = products.find((p) => p.id === id)

    if (!product) {
        return <p>Produto não encontrado</p>
    }
    return (
        <div>
            <h2>{product.nome}</h2>
            <p>Categoria: {product.categoria}</p>
            <p>Marca: {product.marca}</p>
            <p>R$ {product.preco.toFixed(2)}</p>
            <p>Estoque disponível: {product.estoque}</p>
            <button onClick={() => addToCart(product, 1)}>Adicionar ao carrinho</button>
        </div>
    )
}

export default ProductsDetail