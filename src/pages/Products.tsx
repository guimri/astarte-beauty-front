import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../views/components/ProductCard'
import { useApp } from '../controllers/AppController'

const CATEGORIAS = ['Maquiagem', 'Skincare', 'Haircare', 'Perfumes']

function Products() {
    const { products } = useApp()
    const [searchParams, setSearchParams] = useSearchParams()
    const categoriaAtiva = searchParams.get('categoria') ?? ''

    const [busca, setBusca] = useState('')

    function selecionarCategoria(categoria: string) {
        if (categoria === categoriaAtiva) {
            setSearchParams({})
        } else {
            setSearchParams({ categoria })
        }
    }

    const resultados = products.filter((product) => {
        if (categoriaAtiva && product.categoria !== categoriaAtiva) {
            return false
        }
        if (busca.trim() && !`${product.nome} ${product.marca}`.toLowerCase().includes(busca.toLowerCase())) {
            return false
        }
        return true
    })

    return (
        <div className="page">
            <h1>Catálogo</h1>

            <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
                <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar produto ou marca"
                    style={{ maxWidth: 260, marginBottom: 0 }}
                />

                {CATEGORIAS.map((categoria) => (
                    <button
                        key={categoria}
                        className={categoria === categoriaAtiva ? '' : 'btn-outline'}
                        onClick={() => selecionarCategoria(categoria)}
                    >
                        {categoria}
                    </button>
                ))}
            </div>

            {resultados.length === 0 && (
                <p style={{ marginTop: 'var(--space-5)', color: 'var(--color-muted-foreground)' }}>
                    Nenhum produto encontrado.
                </p>
            )}

            <div className="grid grid-products" style={{ marginTop: 'var(--space-6)' }}>
                {resultados.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    )
}

export default Products