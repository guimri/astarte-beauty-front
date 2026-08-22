import { Link } from "react-router-dom"
import ProductCard from "../components/ProductCard"
import { products } from "../data/products"

function Products() {
    return(
        <div>
            <h2>Todos os produtos</h2>
            {products.map((product) => (
                <ProductCard key={product.id} product={product} />
            ))}
        </div>
    )
}

export default Products