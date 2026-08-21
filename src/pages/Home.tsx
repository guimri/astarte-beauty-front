import ProductCard from "../components/ProductCard";

function Home() {
    return (
        <div>
            <h2>Destaques</h2>
            <ProductCard name="Batom Matte" price={39.9}/>
            <ProductCard name="Base Líquida" price={59.9}/>
        </div>
    )
}

export default Home