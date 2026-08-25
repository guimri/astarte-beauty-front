import ProductCard from "../views/components/ProductCard"
import { products } from "../models/ProductsData"

function Products() {
    return(
        <div className="page">
            <h2>Todos os produtos</h2>
            <div className="grid grid-products">
                {products.map((product) =>(
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    )
}

export default Products