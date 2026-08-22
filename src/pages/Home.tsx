import ProductCard from "../views/components/ProductCard"
import { products } from "../models/ProductsData"

function Home() {
    return (
        <div>
            <h2>Destaques</h2>
            {products.map((product) => (
                <ProductCard key={product.id} product={product} />
            ))}
        </div>
    )
}

export default Home