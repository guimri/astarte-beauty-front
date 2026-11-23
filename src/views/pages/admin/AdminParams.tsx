/* Parâmetros do sistema citados pelo DRS: RF0013 (preço mínimo de inativação),
   RN0044 (prazo de bloqueio e aviso), RN0034 (valor mínimo por cartão) e
   RN0072 (período de análise). */

import { useEffect, useState } from 'react'
import { useSupportController } from '../../../controllers/useSupportController'
import Feedback from '../../components/Feedback'
import type { SystemParams } from '../../../models/types'
import { CATEGORIAS, BANDEIRAS } from '../../../models/DomainData'
import { dominioApi, type Fornecedor, type GrupoPrecificacao } from '../../../api/adminCatalogApi'
import '../../components/Checkout.css'
import { paramsApi } from '../../../api/supportApi'

function AdminParams() {
  const { systemParams, updateSystemParams } = useSupportController()

  const [form, setForm] = useState<SystemParams>(systemParams)
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  /* RNF0013 - tabelas de domínio carregadas pelo script de implantação do backend */
  const [grupos, setGrupos] = useState<GrupoPrecificacao[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])

  /* os parâmetros vigentes ficam no backend */
  useEffect(() => {
    paramsApi
      .consultar()
      .then(setForm)
      .catch(() => setErros(['Não foi possível carregar os parâmetros do sistema.']))
    dominioApi.gruposPrecificacao().then(setGrupos).catch(() => setGrupos([]))
    dominioApi.fornecedores().then(setFornecedores).catch(() => setFornecedores([]))
  }, [])

  function set<K extends keyof SystemParams>(campo: K, valor: SystemParams[K]) {
    setForm((prev) => ({ ...prev, [campo]: valor }))
  }

  async function salvar(event: React.FormEvent) {
    event.preventDefault()
    const resultado = await updateSystemParams(form)
    setErros(resultado.erros)
    setSucesso(resultado.ok ? (resultado.mensagem ?? '') : '')
  }

  return (
    <div>
      <p className="eyebrow tracking-luxe">Configuração</p>
      <h1>Parâmetros do sistema</h1>

      <form onSubmit={salvar} className="card" style={{ marginTop: 'var(--space-6)', maxWidth: 'none' }}>
        <div className="checkout-subcard__grid">
          <div>
            <label>Preço mínimo para inativação automática (R$)</label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={form.precoMinimoInativacao}
              onChange={(e) => set('precoMinimoInativacao', Number(e.target.value))}
            />
            <p className="eyebrow">RF0013 — produtos sem estoque e sem venda abaixo deste valor.</p>
          </div>

          <div>
            <label>Prazo de bloqueio do carrinho (minutos)</label>
            <input
              type="number"
              min={1}
              data-cy="param-prazo-bloqueio"
              value={form.prazoBloqueioCarrinhoMinutos}
              onChange={(e) => set('prazoBloqueioCarrinhoMinutos', Number(e.target.value))}
            />
            <p className="eyebrow">RN0044 — contado a partir do último item incluído.</p>
          </div>

          <div>
            <label>Aviso antes da expiração (minutos)</label>
            <input
              type="number"
              min={1}
              data-cy="param-aviso-expiracao"
              value={form.avisoAntesExpiracaoMinutos}
              onChange={(e) => set('avisoAntesExpiracaoMinutos', Number(e.target.value))}
            />
            <p className="eyebrow">RN0044 — notificação ao cliente antes da liberação dos itens.</p>
          </div>

          <div>
            <label>Valor mínimo por cartão (R$)</label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={form.valorMinimoPorCartao}
              onChange={(e) => set('valorMinimoPorCartao', Number(e.target.value))}
            />
            <p className="eyebrow">RN0034 — exceção prevista na RN0035 para pagamento com cupons.</p>
          </div>

          <div>
            <label>Período mínimo de análise (meses)</label>
            <input
              type="number"
              min={1}
              value={form.periodoAnaliseMinimoMeses}
              onChange={(e) => set('periodoAnaliseMinimoMeses', Number(e.target.value))}
            />
            <p className="eyebrow">RN0072</p>
          </div>

          <div>
            <label>Período máximo de análise (meses)</label>
            <input
              type="number"
              min={1}
              value={form.periodoAnaliseMaximoMeses}
              onChange={(e) => set('periodoAnaliseMaximoMeses', Number(e.target.value))}
            />
            <p className="eyebrow">RN0072</p>
          </div>
        </div>

        <Feedback erros={erros} sucesso={sucesso} />

        <button data-cy="param-salvar" type="submit" style={{ marginTop: 'var(--space-4)' }}>
          Salvar parâmetros
        </button>
      </form>

      {/* RNF0013 - tabelas de domínio carregadas na implantação do sistema */}
      <h2 style={{ marginTop: 'var(--space-7)' }}>Tabelas de domínio</h2>
      <p className="eyebrow">
        Registros carregados na implantação do sistema (RNF0013) e usados em todos os cadastros.
      </p>

      <div
        className="grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginTop: 'var(--space-4)' }}
      >
        <div className="card">
          <p className="eyebrow tracking-luxe">Grupos de precificação</p>
          <ul style={{ margin: 0, fontSize: '0.9rem' }}>
            {grupos.map((grupo) => (
              <li key={grupo.id}>
                {grupo.nome} — margem de {grupo.margem}%
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <p className="eyebrow tracking-luxe">Fornecedores</p>
          <ul style={{ margin: 0, fontSize: '0.9rem' }}>
            {fornecedores.map((fornecedor) => (
              <li key={fornecedor.id}>{fornecedor.nome}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <p className="eyebrow tracking-luxe">Categorias</p>
          <ul style={{ margin: 0, fontSize: '0.9rem' }}>
            {CATEGORIAS.map((categoria) => (
              <li key={categoria}>{categoria}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <p className="eyebrow tracking-luxe">Bandeiras de cartão</p>
          <ul style={{ margin: 0, fontSize: '0.9rem' }}>
            {BANDEIRAS.map((bandeira) => (
              <li key={bandeira}>{bandeira}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default AdminParams
