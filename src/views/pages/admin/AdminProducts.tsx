/* RF0011 a RF0016 + RN0011 a RN0017 + RF0052/RN0013/RN0014. */

import { useState } from 'react'
import { useCatalogController } from '../../../controllers/useCatalogController'
import { useSessionController } from '../../../controllers/useSessionController'
import { useSupportController } from '../../../controllers/useSupportController'
import Modal from '../../components/Modal'
import Feedback from '../../components/Feedback'
import type { Product } from '../../../models/types'
import {
  CATEGORIAS,
  CATEGORIAS_ATIVACAO,
  CATEGORIAS_INATIVACAO,
  GRUPOS_PRECIFICACAO,
  INDICACOES_USO,
  TIPOS_PRODUTO,
} from '../../../models/DomainData'
import { createEmptyProduct, getAvailableStock } from '../../../models/ProductModel'
import { calculateSalePrice, getMargem, getMargemAplicada } from '../../../models/PricingModel'
import { formatBRL } from '../../../utils/masks'
import '../../components/Checkout.css'

function AdminProducts() {
  const { products, addProduct, updateProduct, changeProductStatus, runAutoInactivation, searchProducts } =
    useCatalogController()
  const { isGerente } = useSessionController()
  const { systemParams } = useSupportController()

  const [filtro, setFiltro] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [form, setForm] = useState<Product>(createEmptyProduct(products))
  const [autorizacaoGerente, setAutorizacaoGerente] = useState(false)

  const [modalStatus, setModalStatus] = useState<Product | null>(null)
  const [categoriaStatus, setCategoriaStatus] = useState('')
  const [justificativa, setJustificativa] = useState('')

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  const lista = searchProducts({ texto: filtro })

  const precoSugerido = calculateSalePrice(form.custo, form.grupoPrecificacaoId)
  const margemGrupo = getMargem(form.grupoPrecificacaoId)
  const margemAplicada = getMargemAplicada(form.preco, form.custo)

  function abrirNovo() {
    setErros([])
    setSucesso('')
    const novo = createEmptyProduct(products)
    setForm({ ...novo, preco: 0 })
    setEditandoId(null)
    setAutorizacaoGerente(false)
    setModalAberto(true)
  }

  function abrirEdicao(product: Product) {
    setErros([])
    setSucesso('')
    setForm({ ...product, dimensoes: { ...product.dimensoes }, categorias: [...product.categorias] })
    setEditandoId(product.id)
    setAutorizacaoGerente(false)
    setModalAberto(true)
  }

  function set<K extends keyof Product>(campo: K, valor: Product[K]) {
    setForm((prev) => ({ ...prev, [campo]: valor }))
  }

  function setDimensao(campo: keyof Product['dimensoes'], valor: number) {
    setForm((prev) => ({ ...prev, dimensoes: { ...prev.dimensoes, [campo]: valor } }))
  }

  /* RN0012 - um produto pode estar associado a mais de uma categoria */
  function alternarCategoria(categoria: string) {
    setForm((prev) => ({
      ...prev,
      categorias: prev.categorias.includes(categoria)
        ? prev.categorias.filter((item) => item !== categoria)
        : [...prev.categorias, categoria],
    }))
  }

  function salvar() {
    const resultado = editandoId
      ? updateProduct(editandoId, form, autorizacaoGerente)
      : addProduct(form)

    setErros(resultado.erros)

    if (resultado.ok) {
      setSucesso(resultado.mensagem ?? '')
      setModalAberto(false)
    }
  }

  function abrirModalStatus(product: Product) {
    setErros([])
    setSucesso('')
    setModalStatus(product)
    setCategoriaStatus('')
    setJustificativa('')
  }

  function confirmarStatus() {
    if (!modalStatus) {
      return
    }

    const resultado = changeProductStatus(
      modalStatus.id,
      !modalStatus.ativo,
      categoriaStatus,
      justificativa
    )

    setErros(resultado.erros)

    if (resultado.ok) {
      setSucesso(resultado.mensagem ?? '')
      setModalStatus(null)
    }
  }

  function executarInativacaoAutomatica() {
    const resultado = runAutoInactivation()
    setErros([])
    setSucesso(resultado.mensagem)
  }

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div>
          <p className="eyebrow tracking-luxe">Cadastro</p>
          <h1>Produtos</h1>
        </div>
        <div className="row">
          <button className="btn-outline" onClick={executarInativacaoAutomatica}>
            Inativação automática
          </button>
          <button onClick={abrirNovo}>Novo produto</button>
        </div>
      </div>

      <p className="eyebrow">
        Inativação automática: produtos sem estoque, sem vendas e com preço inferior a{' '}
        {formatBRL(systemParams.precoMinimoInativacao)} (parâmetro do sistema).
      </p>

      <Feedback erros={erros} sucesso={sucesso} />

      <input
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        placeholder="Filtrar por nome, marca, código, tipo ou categoria"
        style={{ maxWidth: 380, marginTop: 'var(--space-5)' }}
      />

      <table className="admin-table" style={{ marginTop: 'var(--space-4)' }}>
        <thead>
          <tr>
            <th>Produto</th>
            <th>Categorias</th>
            <th>Custo</th>
            <th>Preço</th>
            <th>Estoque</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {lista.map((product) => (
            <tr key={product.id}>
              <td>
                <strong>{product.nome}</strong>
                <p className="eyebrow" style={{ margin: 0 }}>
                  {product.codigo} · {product.marca} · {product.tipoProduto}
                </p>
              </td>
              <td>{product.categorias.join(', ')}</td>
              <td>{formatBRL(product.custo)}</td>
              <td className="price">{formatBRL(product.preco)}</td>
              <td style={product.estoque === 0 ? { color: 'var(--color-danger)' } : undefined}>
                {product.estoque}
                {product.reservado > 0 && (
                  <span className="eyebrow" style={{ display: 'block' }}>
                    {product.reservado} reservado(s) · {getAvailableStock(product)} livre(s)
                  </span>
                )}
              </td>
              <td>
                <span
                  className={
                    product.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'
                  }
                >
                  {product.ativo ? 'Ativo' : 'Inativo'}
                </span>
                {product.motivoStatus && (
                  <span className="eyebrow" style={{ display: 'block' }}>
                    {product.motivoStatus.categoria}
                  </span>
                )}
              </td>
              <td>
                <button className="btn-ghost" onClick={() => abrirEdicao(product)}>
                  Editar
                </button>
                <button className="btn-ghost" onClick={() => abrirModalStatus(product)}>
                  {product.ativo ? 'Inativar' : 'Ativar'}
                </button>
              </td>
            </tr>
          ))}

          {lista.length === 0 && (
            <tr>
              <td colSpan={7} style={{ color: 'var(--color-muted-foreground)' }}>
                Nenhum produto encontrado para "{filtro}".
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {modalAberto && (
        <Modal
          title={editandoId ? 'Editar produto' : 'Novo produto'}
          onClose={() => setModalAberto(false)}
          footer={
            <>
              <button className="btn-outline" onClick={() => setModalAberto(false)}>
                Cancelar
              </button>
              <button onClick={salvar}>Salvar produto</button>
            </>
          }
        >
          <p className="eyebrow tracking-luxe">Identificação · {form.codigo}</p>

          <div className="checkout-subcard__grid">
            <div>
              <label>Nome</label>
              <input value={form.nome} onChange={(e) => set('nome', e.target.value)} />
            </div>
            <div>
              <label>Marca</label>
              <input value={form.marca} onChange={(e) => set('marca', e.target.value)} />
            </div>
            <div>
              <label>Fabricante</label>
              <input value={form.fabricante} onChange={(e) => set('fabricante', e.target.value)} />
            </div>
            <div>
              <label>Tipo de produto</label>
              <select value={form.tipoProduto} onChange={(e) => set('tipoProduto', e.target.value)}>
                <option value="">Selecione</option>
                {TIPOS_PRODUTO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Volume</label>
              <input
                value={form.volume}
                placeholder="Ex.: 30 ml"
                onChange={(e) => set('volume', e.target.value)}
              />
            </div>
            <div>
              <label>Indicação de uso</label>
              <select value={form.indicacaoUso} onChange={(e) => set('indicacaoUso', e.target.value)}>
                <option value="">Não aplicável</option>
                {INDICACOES_USO.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Código de barras</label>
              <input value={form.codigoBarras} onChange={(e) => set('codigoBarras', e.target.value)} />
            </div>
          </div>

          <div style={{ marginTop: 'var(--space-3)' }}>
            <label>Descrição</label>
            <input value={form.descricao} onChange={(e) => set('descricao', e.target.value)} style={{ maxWidth: 'none' }} />
          </div>

          {/* RN0012 - associação com mais de uma categoria */}
          <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-4)' }}>
            Categorias
          </p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {CATEGORIAS.map((categoria) => (
              <label key={categoria} className="row" style={{ marginBottom: 0, width: 'auto' }}>
                <input
                  type="checkbox"
                  checked={form.categorias.includes(categoria)}
                  onChange={() => alternarCategoria(categoria)}
                />
                {categoria}
              </label>
            ))}
          </div>

          <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-5)' }}>
            Dimensões
          </p>
          <div className="checkout-subcard__grid">
            <div>
              <label>Altura (cm)</label>
              <input
                type="number"
                step="0.1"
                value={form.dimensoes.altura}
                onChange={(e) => setDimensao('altura', Number(e.target.value))}
              />
            </div>
            <div>
              <label>Largura (cm)</label>
              <input
                type="number"
                step="0.1"
                value={form.dimensoes.largura}
                onChange={(e) => setDimensao('largura', Number(e.target.value))}
              />
            </div>
            <div>
              <label>Profundidade (cm)</label>
              <input
                type="number"
                step="0.1"
                value={form.dimensoes.profundidade}
                onChange={(e) => setDimensao('profundidade', Number(e.target.value))}
              />
            </div>
            <div>
              <label>Peso (g)</label>
              <input
                type="number"
                step="1"
                value={form.dimensoes.peso}
                onChange={(e) => setDimensao('peso', Number(e.target.value))}
              />
            </div>
          </div>

          {/* RF0052 / RN0013 / RN0014 - precificação */}
          <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-5)' }}>
            Precificação
          </p>
          <div className="checkout-subcard__grid">
            <div>
              <label>Grupo de precificação</label>
              <select
                value={form.grupoPrecificacaoId}
                onChange={(e) => {
                  const grupoId = e.target.value
                  setForm((prev) => ({
                    ...prev,
                    grupoPrecificacaoId: grupoId,
                    preco: calculateSalePrice(prev.custo, grupoId),
                  }))
                }}
              >
                {GRUPOS_PRECIFICACAO.map((grupo) => (
                  <option key={grupo.id} value={grupo.id}>
                    {grupo.nome} (margem {grupo.margem}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Valor de custo</label>
              <input
                type="number"
                step="0.01"
                value={form.custo}
                onChange={(e) => {
                  const custo = Number(e.target.value)
                  setForm((prev) => ({
                    ...prev,
                    custo,
                    preco: calculateSalePrice(custo, prev.grupoPrecificacaoId),
                  }))
                }}
              />
            </div>
            <div>
              <label>Valor de venda</label>
              <input
                type="number"
                step="0.01"
                value={form.preco}
                onChange={(e) => set('preco', Number(e.target.value))}
              />
            </div>
            <div>
              <label>Estoque inicial</label>
              <input
                type="number"
                value={form.estoque}
                disabled={Boolean(editandoId)}
                onChange={(e) => set('estoque', Number(e.target.value))}
              />
            </div>
          </div>

          <p className="eyebrow" style={{ marginTop: 'var(--space-3)' }}>
            Valor sugerido pelo grupo: {formatBRL(precoSugerido)} (margem de {margemGrupo}%). Margem
            praticada: {margemAplicada}%.
          </p>

          {/* RN0014 - valor abaixo da margem exige autorização de gerente de vendas */}
          {form.preco < precoSugerido && (
            <div style={{ marginTop: 'var(--space-3)' }}>
              <p className="error-text" style={{ margin: 0 }}>
                O valor informado está abaixo da margem do grupo de precificação.
              </p>
              {isGerente ? (
                <label className="row" style={{ marginTop: 'var(--space-2)', marginBottom: 0, width: 'auto' }}>
                  <input
                    type="checkbox"
                    checked={autorizacaoGerente}
                    onChange={(e) => setAutorizacaoGerente(e.target.checked)}
                  />
                  Autorizo, como gerente de vendas, o valor abaixo da margem
                </label>
              ) : (
                <p className="eyebrow" style={{ margin: 0 }}>
                  É necessária a autorização de um gerente de vendas para salvar este valor.
                </p>
              )}
            </div>
          )}

          <Feedback erros={erros} />
        </Modal>
      )}

      {/* RN0015 / RN0017 - categoria e justificativa de ativação/inativação */}
      {modalStatus && (
        <Modal
          title={`${modalStatus.ativo ? 'Inativar' : 'Ativar'} ${modalStatus.nome}`}
          onClose={() => setModalStatus(null)}
          footer={
            <>
              <button className="btn-outline" onClick={() => setModalStatus(null)}>
                Cancelar
              </button>
              <button onClick={confirmarStatus}>Confirmar</button>
            </>
          }
        >
          <label>Categoria de {modalStatus.ativo ? 'inativação' : 'ativação'}</label>
          <select
            value={categoriaStatus}
            onChange={(e) => setCategoriaStatus(e.target.value)}
            style={{ maxWidth: 'none' }}
          >
            <option value="">Selecione</option>
            {(modalStatus.ativo ? CATEGORIAS_INATIVACAO : CATEGORIAS_ATIVACAO).map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </select>

          <label>Justificativa</label>
          <input
            value={justificativa}
            onChange={(e) => setJustificativa(e.target.value)}
            style={{ maxWidth: 'none' }}
          />

          <Feedback erros={erros} />
        </Modal>
      )}
    </div>
  )
}

export default AdminProducts
