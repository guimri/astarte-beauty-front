import { Link } from 'react-router-dom'
import ProductCard from '../views/components/ProductCard'
import AstarteMark from '../views/components/AstarteMark'
import { useApp } from '../controllers/AppController'
import '../views/components/Home.css'

const CATEGORIAS = ['Maquiagem', 'Skincare', 'Haircare', 'Perfumes']

const DIFERENCIAIS = [
    ['Fórmulas veganas', 'Sem testes em animais, com ativos de origem botânica.'],
    ['Entrega calculada', 'Frete transparente por região, calculado no checkout.'],
    ['Troca facilitada', 'Solicite a troca pelo painel de pedidos e receba um cupom.'],
]

function Home() {
    const { products } = useApp()
    const destaques = products.filter((product) => product.ativo).slice(0, 8)

    return (
        <div>
            <section className="home-hero">
                <div className="home-hero__overlay">
                    <p className="eyebrow tracking-luxe" style={{ color: 'var(--color-gold)' }}>
                        Coleção 2026
                    </p>
                    <h1 className="home-hero__title">A beleza como ritual, não como pressa.</h1>
                    <p className="home-hero__subtitle">
                        Maquiagem, skincare, haircare e perfumaria criados em pequenos lotes, com
                        fórmulas veganas e embalagens recarregáveis.
                    </p>
                    <div className="row" style={{ marginTop: 'var(--space-5)' }}>
                        <Link to="/produtos">
                            <button>Explorar catálogo</button>
                        </Link>
                    </div>
                </div>
            </section>

            <section className="page">
                <div className="grid home-categories">
                    {CATEGORIAS.map((categoria) => (
                        <Link key={categoria} to={`/produtos?categoria=${categoria}`} className="home-category">
                            <AstarteMark size={22} color="var(--color-border)" />
                            <span className="home-category__label">{categoria}</span>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="page">
                <div className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: 'var(--space-5)' }}>
                    <div>
                        <p className="eyebrow tracking-luxe">Seleção da casa</p>
                        <h2 style={{ margin: 0 }}>Favoritos Astarte</h2>
                    </div>
                    <Link to="/produtos" className="eyebrow tracking-luxe">Ver tudo</Link>
                </div>

                <div className="grid grid-products" style={{ marginTop: 'var(--space-6)' }}>
                    {destaques.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </section>

            <section className="page">
                <div className="grid home-highlights">
                    {DIFERENCIAIS.map(([titulo, descricao]) => (
                        <div key={titulo} style={{ textAlign: 'center' }}>
                            <h3>{titulo}</h3>
                            <p style={{ color: 'var(--color-muted-foreground)', margin: '0 auto', maxWidth: 260 }}>
                                {descricao}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    )
}

export default Home