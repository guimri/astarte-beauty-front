import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Minus, Plus } from 'lucide-react'
import { useCartController } from '../../controllers/useCartController'
import { productsApi, toProduct } from '../../api/productsApi'
import type { Product } from '../../models/types'
import AstarteMark from '../components/AstarteMark'
import Feedback from '../components/Feedback'
import { getAvailableStock } from '../../models/ProductModel'
import { formatBRL } from '../../utils/masks'
import '../components/ProductsDetail.css'

function ProductDetail() {
  const { id } = useParams()
  const { addToCart } = useCartController()
  const navigate = useNavigate()

  const [product, setProduct] = useState<Product | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [quantidade, setQuantidade] = useState(1)
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  /* RF0015 - dados e disponível em estoque sempre lidos do backend */
  useEffect(() => {
    if (!id) {
      return
    }
    let ativo = true
    productsApi
      .buscarPorId(id)
      .then((remoto) => ativo && setProduct(toProduct(remoto)))
      .catch(() => ativo && setProduct(null))
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [id])

  async function recarregarProduto() {
    if (id) {
      setProduct(toProduct(await productsApi.buscarPorId(id)))
    }
  }

  if (carregando) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <p className="eyebrow tracking-luxe">Carregando produto...</p>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="page" style={{ textAlign: 'center' }}>
        <h2>Produto não encontrado</h2>
        <Link to="/produtos">Voltar ao catálogo</Link>
      </div>
    )
  }

  /* RN0031 - o estoque disponível desconta os itens já colocados em carrinhos */
  const disponivel = getAvailableStock(product)
  const indisponivel = !product.ativo || disponivel === 0

  /* RF0031/RF0032 - adiciona ao carrinho com a quantidade escolhida */
  async function handleAdd(irParaCarrinho: boolean) {
    const resultado = await addToCart(product!, quantidade)

    if (resultado.precisaLogin) {
      navigate('/entrar')
      return
    }

    setErros(resultado.erros)
    setSucesso(resultado.ok ? (resultado.mensagem ?? '') : '')

    if (resultado.ok) {
      setQuantidade(1)
      if (irParaCarrinho) {
        navigate('/carrinho')
      } else {
        await recarregarProduto()
      }
    }
  }

  return (
    <div className="page">
      <nav className="eyebrow">
        <Link to="/">Início</Link> / <Link to="/produtos">Catálogo</Link> / {product.nome}
      </nav>

      <div className="product-detail__layout">
        <div className="product-detail__image-wrap">
          {product.imagem ? (
            <img src={product.imagem} alt={product.nome} className="product-detail__image" />
          ) : (
            <AstarteMark size={48} color="var(--color-border)" />
          )}
        </div>

        <div>
          <p className="eyebrow tracking-luxe">
            {product.marca} · {product.codigo}
          </p>
          <h1 style={{ marginTop: 'var(--space-2)' }}>{product.nome}</h1>

          <div className="row" style={{ flexWrap: 'wrap', marginTop: 'var(--space-2)' }}>
            {product.categorias.map((categoria) => (
              <span key={categoria} className="status-badge">
                {categoria}
              </span>
            ))}
            <span className="status-badge status-badge--muted">{product.tipoProduto}</span>
          </div>

          <p className="price" style={{ fontSize: '1.8rem', marginTop: 'var(--space-4)' }}>
            {formatBRL(product.preco)}
          </p>

          <p style={{ color: 'var(--color-muted-foreground)' }}>{product.descricao}</p>

          <hr />

          {/* RN0011 - dados cadastrais do produto */}
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 'var(--space-3)' }}>
            <div>
              <p className="eyebrow tracking-luxe">Fabricante</p>
              <p style={{ margin: 0 }}>{product.fabricante}</p>
            </div>
            <div>
              <p className="eyebrow tracking-luxe">Volume</p>
              <p style={{ margin: 0 }}>{product.volume}</p>
            </div>
            {product.indicacaoUso && (
              <div>
                <p className="eyebrow tracking-luxe">Indicação de uso</p>
                <p style={{ margin: 0 }}>{product.indicacaoUso}</p>
              </div>
            )}
            <div>
              <p className="eyebrow tracking-luxe">Dimensões</p>
              <p style={{ margin: 0 }}>
                {product.dimensoes.altura} × {product.dimensoes.largura} × {product.dimensoes.profundidade} cm
              </p>
            </div>
            <div>
              <p className="eyebrow tracking-luxe">Peso</p>
              <p style={{ margin: 0 }}>{product.dimensoes.peso} g</p>
            </div>
            <div>
              <p className="eyebrow tracking-luxe">Código de barras</p>
              <p style={{ margin: 0 }}>{product.codigoBarras}</p>
            </div>
          </div>

          <hr />

          {indisponivel ? (
            <p className="error-text" data-cy="produto-indisponivel">
              {product.ativo ? 'Produto esgotado no momento.' : 'Produto indisponível.'}
            </p>
          ) : (
            <p style={{ color: 'var(--color-teal)' }} data-cy="produto-disponivel">
              {disponivel} unidade(s) disponível(is)
            </p>
          )}

          <div className="row" style={{ marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
            <div className="product-detail__stepper">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                aria-label="Diminuir"
                data-cy="produto-diminuir"
              >
                <Minus size={14} />
              </button>
              <span data-cy="produto-quantidade">{quantidade}</span>
              <button
                type="button"
                className="btn-ghost"
                disabled={quantidade >= disponivel}
                onClick={() => setQuantidade((q) => Math.min(disponivel, q + 1))}
                aria-label="Aumentar"
                data-cy="produto-aumentar"
              >
                <Plus size={14} />
              </button>
            </div>

            <button data-cy="produto-adicionar" onClick={() => handleAdd(false)} disabled={indisponivel}>
              Adicionar ao carrinho
            </button>
            <button
              data-cy="produto-comprar"
              className="btn-outline"
              onClick={() => handleAdd(true)}
              disabled={indisponivel}
            >
              Comprar agora
            </button>
          </div>

          <Feedback erros={erros} sucesso={sucesso} />
        </div>
      </div>
    </div>
  )
}

export default ProductDetail
