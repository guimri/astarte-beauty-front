/* RNF0044 (Recomendação personalizada) - item 1: vitrine de recomendações
   geradas a partir do histórico de compras e das preferências do cliente. */

import { useSupportController } from '../../controllers/useSupportController'
import { useSessionController } from '../../controllers/useSessionController'
import ProductCard from './ProductCard'

type RecommendationShelfProps = {
  titulo?: string
  limite?: number
}

function RecommendationShelf({
  titulo = 'Selecionados para você',
  limite = 4,
}: RecommendationShelfProps) {
  const { loggedInCustomer } = useSessionController()
  const { recommendForCustomer } = useSupportController()

  const recomendados = recommendForCustomer(limite)

  if (recomendados.length === 0) {
    return null
  }

  return (
    <section className="page">
      <div
        className="row"
        style={{
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: 'var(--space-5)',
        }}
      >
        <div>
          <p className="eyebrow tracking-luxe">Recomendação personalizada</p>
          <h2 style={{ margin: 0 }}>{titulo}</h2>
        </div>
        <p className="eyebrow" style={{ margin: 0, maxWidth: 280, textAlign: 'right' }}>
          {loggedInCustomer
            ? 'Sugestões geradas a partir do seu histórico de compras, preferências e avaliações.'
            : 'Entre na sua conta para receber sugestões baseadas no seu histórico.'}
        </p>
      </div>

      <div className="grid grid-products" style={{ marginTop: 'var(--space-6)' }}>
        {recomendados.map((item) => (
          <ProductCard key={item.product.id} product={item.product} nota={`Porque ${item.motivo}`} />
        ))}
      </div>
    </section>
  )
}

export default RecommendationShelf
