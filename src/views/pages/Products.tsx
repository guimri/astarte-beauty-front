/* RF0015 - consulta de produtos por filtro combinado ou isolado:
   categoria, marca, tipo de produto, indicação de uso e faixa de preço. */

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useCatalogController } from '../../controllers/useCatalogController'
import { CATEGORIAS, INDICACOES_USO, TIPOS_PRODUTO } from '../../models/DomainData'
import '../components/Tabs.css'

function Products() {
  const { searchProducts, marcas } = useCatalogController()
  const [searchParams, setSearchParams] = useSearchParams()

  const categoriaUrl = searchParams.get('categoria') ?? ''

  const [busca, setBusca] = useState('')
  const [marcasSelecionadas, setMarcasSelecionadas] = useState<string[]>([])
  const [tiposSelecionados, setTiposSelecionados] = useState<string[]>([])
  const [indicacao, setIndicacao] = useState('')
  const [precoMinimo, setPrecoMinimo] = useState('')
  const [precoMaximo, setPrecoMaximo] = useState('')
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)

  const categoriasSelecionadas = categoriaUrl ? [categoriaUrl] : []

  function selecionarCategoria(categoria: string) {
    if (categoria === categoriaUrl) {
      setSearchParams({})
    } else {
      setSearchParams({ categoria })
    }
  }

  function alternar(lista: string[], setLista: (valor: string[]) => void, item: string) {
    setLista(lista.includes(item) ? lista.filter((i) => i !== item) : [...lista, item])
  }

  function limparFiltros() {
    setSearchParams({})
    setBusca('')
    setMarcasSelecionadas([])
    setTiposSelecionados([])
    setIndicacao('')
    setPrecoMinimo('')
    setPrecoMaximo('')
  }

  const resultados = searchProducts({
    somenteAtivos: true,
    texto: busca,
    categorias: categoriasSelecionadas,
    marcas: marcasSelecionadas,
    tiposProduto: tiposSelecionados,
    indicacaoUso: indicacao || undefined,
    precoMinimo: precoMinimo ? Number(precoMinimo) : null,
    precoMaximo: precoMaximo ? Number(precoMaximo) : null,
  })

  const filtrosAtivos =
    categoriasSelecionadas.length +
    marcasSelecionadas.length +
    tiposSelecionados.length +
    (indicacao ? 1 : 0) +
    (precoMinimo ? 1 : 0) +
    (precoMaximo ? 1 : 0)

  return (
    <div className="page">
      <p className="eyebrow tracking-luxe">Catálogo</p>
      <h1>Produtos de beleza</h1>

      <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
        <input
          data-cy="catalogo-busca"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, marca ou código"
          style={{ maxWidth: 280, marginBottom: 0 }}
        />

        {CATEGORIAS.map((categoria) => (
          <button
            key={categoria}
            className={categoria === categoriaUrl ? '' : 'btn-outline'}
            onClick={() => selecionarCategoria(categoria)}
          >
            {categoria}
          </button>
        ))}

        <button className="btn-ghost" onClick={() => setFiltrosAbertos((prev) => !prev)}>
          {filtrosAbertos ? 'Ocultar filtros' : `Mais filtros${filtrosAtivos > 0 ? ` (${filtrosAtivos})` : ''}`}
        </button>
      </div>

      {filtrosAbertos && (
        <div className="card" style={{ marginTop: 'var(--space-4)', maxWidth: 'none' }}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div>
              <p className="eyebrow tracking-luxe">Marca</p>
              <div className="stack" style={{ gap: 'var(--space-1)' }}>
                {marcas.map((marca) => (
                  <label key={marca} className="row" style={{ marginBottom: 0, width: 'auto' }}>
                    <input
                      type="checkbox"
                      checked={marcasSelecionadas.includes(marca)}
                      onChange={() => alternar(marcasSelecionadas, setMarcasSelecionadas, marca)}
                    />
                    {marca}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="eyebrow tracking-luxe">Tipo de produto</p>
              <div className="stack" style={{ gap: 'var(--space-1)' }}>
                {TIPOS_PRODUTO.map((tipo) => (
                  <label key={tipo} className="row" style={{ marginBottom: 0, width: 'auto' }}>
                    <input
                      type="checkbox"
                      checked={tiposSelecionados.includes(tipo)}
                      onChange={() => alternar(tiposSelecionados, setTiposSelecionados, tipo)}
                    />
                    {tipo}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="eyebrow tracking-luxe">Indicação de uso</p>
              <select value={indicacao} onChange={(e) => setIndicacao(e.target.value)}>
                <option value="">Todas</option>
                {INDICACOES_USO.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-4)' }}>
                Faixa de preço
              </p>
              <div className="row">
                <input
                  type="number"
                  min={0}
                  placeholder="Mínimo"
                  value={precoMinimo}
                  onChange={(e) => setPrecoMinimo(e.target.value)}
                  style={{ marginBottom: 0 }}
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Máximo"
                  value={precoMaximo}
                  onChange={(e) => setPrecoMaximo(e.target.value)}
                  style={{ marginBottom: 0 }}
                />
              </div>
            </div>
          </div>

          <button className="btn-outline" onClick={limparFiltros} style={{ marginTop: 'var(--space-4)' }}>
            Limpar filtros
          </button>
        </div>
      )}

      <p className="eyebrow" style={{ marginTop: 'var(--space-5)' }}>
        {resultados.length} produto(s) encontrado(s)
      </p>

      {resultados.length === 0 && (
        <p style={{ color: 'var(--color-muted-foreground)' }}>
          Nenhum produto encontrado para os filtros selecionados.
        </p>
      )}

      <div className="grid grid-products" style={{ marginTop: 'var(--space-4)' }}>
        {resultados.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}

export default Products
