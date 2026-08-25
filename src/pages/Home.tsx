import ProductCard from "../views/components/ProductCard"
import { products } from "../models/ProductsData"

function Home() {
    return (
        <div className="page">
            <span className="eyebrow">Astarte Beauty</span>
            <h1>Beleza com a força de um ritual</h1>
            <p>Uma seleção de produtos pensados para o seu cuidado diário</p>

            <h2 style={{ marginTop: 'var(--space-6)'}}>Destaques</h2>
            <div className="grid grid-products">
                {products.map((product) =>(
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    )
}

export default Home