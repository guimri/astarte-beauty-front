/* RF0011 a RF0016 + RN0011 a RN0017 + RF0052/RN0013/RN0014 + RNF0021.
   Cadastro, consulta, alteração, ativação/inativação (manual e automática) de
   produtos, tudo pelo backend. O estoque entra só pela tela Estoque (RF0051). */

import { useCallback, useEffect, useState } from 'react'
import { useSessionController } from '../../../controllers/useSessionController'
import Modal from '../../components/Modal'
import Feedback from '../../components/Feedback'
import {
  CATEGORIAS,
  CATEGORIAS_ATIVACAO,
  CATEGORIAS_INATIVACAO,
  INDICACOES_USO,
  TIPOS_PRODUTO,
} from '../../../models/DomainData'
import {
  adminProductsApi,
  calcularPrecoVenda,
  dominioApi,
  type AdminProduct,
  type GrupoPrecificacao,
  type ProdutoForm,
} from '../../../api/adminCatalogApi'
import { paramsApi } from '../../../api/supportApi'
import { mensagemDoErro } from '../../../api/http'
import { formatBRL } from '../../../utils/masks'
import '../../components/Checkout.css'

type Filtros = {
  nome: string
  codigo: string
  categoria: string
  marca: string
  tipoProduto: string
  indicacaoUso: string
  precoMin: string
  precoMax: string
  status: '' | 'ativos' | 'inativos'
}

const FILTROS_VAZIOS: Filtros = {
  nome: '',
  codigo: '',
  categoria: '',
  marca: '',
  tipoProduto: '',
  indicacaoUso: '',
  precoMin: '',
  precoMax: '',
  status: 'ativos', // a consulta abre com os produtos ativos; "Situação" mostra também os inativos
}

function formVazio(grupoId: string): ProdutoForm {
  return {
    nome: '',
    marca: '',
    categorias: [],
    tipoProduto: '',
    fabricante: '',
    descricao: '',
    volume: '',
    indicacaoUso: '',
    dimensoes: { altura: 0, largura: 0, profundidade: 0, peso: 0 },
    grupoPrecificacaoId: grupoId,
    codigoBarras: '',
    custo: 0,
    preco: 0,
  }
}

function paraConsulta(f: Filtros) {
  return {
    nome: f.nome.trim() || undefined,
    codigo: f.codigo.trim() || undefined,
    categoria: f.categoria || undefined,
    marca: f.marca.trim() || undefined,
    tipoProduto: f.tipoProduto || undefined,
    indicacaoUso: f.indicacaoUso || undefined,
    precoMin: f.precoMin ? Number(f.precoMin) : undefined,
    precoMax: f.precoMax ? Number(f.precoMax) : undefined,
    ativo: f.status === '' ? undefined : f.status === 'ativos',
  }
}

/* inclui o valor atual quando ele não está na lista padrão (ex.: tipo cadastrado antes) */
const comAtual = (lista: string[], atual: string) => (atual && !lista.includes(atual) ? [...lista, atual] : lista)

function AdminProducts() {
  const { isGerente } = useSessionController()

  const [produtos, setProdutos] = useState<AdminProduct[]>([])
  const [grupos, setGrupos] = useState<GrupoPrecificacao[]>([])
  const [precoMinimoInativacao, setPrecoMinimoInativacao] = useState<number | null>(null)
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VAZIOS)
  const [consultando, setConsultando] = useState(false)

  const [modalAberto, setModalAberto] = useState(false)
  const [editando, setEditando] = useState<AdminProduct | null>(null)
  const [form, setForm] = useState<ProdutoForm>(formVazio(''))
  const [autorizacaoGerente, setAutorizacaoGerente] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [errosModal, setErrosModal] = useState<string[]>([])

  const [modalStatus, setModalStatus] = useState<AdminProduct | null>(null)
  const [categoriaStatus, setCategoriaStatus] = useState('')
  const [justificativa, setJustificativa] = useState('')

  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')

  /* RF0015 - consulta com os filtros combinados ou isolados */
  const consultar = useCallback((f: Filtros) => {
    setConsultando(true)
    return adminProductsApi
      .buscar(paraConsulta(f))
      .then(setProdutos)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
      .finally(() => setConsultando(false))
  }, [])

  useEffect(() => {
    adminProductsApi
      .buscar(paraConsulta(FILTROS_VAZIOS))
      .then(setProdutos)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
    dominioApi
      .gruposPrecificacao()
      .then(setGrupos)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
    paramsApi
      .consultar()
      .then((p) => setPrecoMinimoInativacao(p.precoMinimoInativacao))
      .catch(() => setPrecoMinimoInativacao(null))
  }, [])

  const grupoDoForm = grupos.find((g) => g.id === form.grupoPrecificacaoId)
  const precoPelaMargem = grupoDoForm ? calcularPrecoVenda(form.custo, grupoDoForm.margem) : 0
  const abaixoDaMargem = Boolean(editando) && form.preco < precoPelaMargem
  const margemPraticada = form.custo > 0 ? ((form.preco / form.custo - 1) * 100).toFixed(1).replace('.', ',') : '0'

  function setFiltro<K extends keyof Filtros>(campo: K, valor: Filtros[K]) {
    setFiltros((prev) => ({ ...prev, [campo]: valor }))
  }

  function set<K extends keyof ProdutoForm>(campo: K, valor: ProdutoForm[K]) {
    setForm((prev) => ({ ...prev, [campo]: valor }))
  }

  function setDimensao(campo: keyof ProdutoForm['dimensoes'], valor: number) {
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

  /* RF0052 - custo ou grupo alterados: o valor de venda volta ao calculado pela margem */
  function alterarPrecificacao(custo: number, grupoId: string) {
    const grupo = grupos.find((g) => g.id === grupoId)
    setForm((prev) => ({
      ...prev,
      custo,
      grupoPrecificacaoId: grupoId,
      preco: grupo ? calcularPrecoVenda(custo, grupo.margem) : prev.preco,
    }))
  }

  function abrirNovo() {
    setErros([])
    setSucesso('')
    setErrosModal([])
    const essencial = grupos.find((g) => g.nome === 'Linha Essencial') ?? grupos[0]
    setForm(formVazio(essencial?.id ?? ''))
    setEditando(null)
    setAutorizacaoGerente(false)
    setModalAberto(true)
  }

  function abrirEdicao(produto: AdminProduct) {
    setErros([])
    setSucesso('')
    setErrosModal([])
    setForm({
      nome: produto.nome,
      marca: produto.marca,
      categorias: [...produto.categorias],
      tipoProduto: produto.tipoProduto,
      fabricante: produto.fabricante,
      descricao: produto.descricao,
      volume: produto.volume,
      indicacaoUso: produto.indicacaoUso ?? '',
      dimensoes: { ...produto.dimensoes },
      grupoPrecificacaoId: produto.grupoPrecificacaoId,
      codigoBarras: produto.codigoBarras,
      custo: produto.custo,
      preco: produto.preco,
    })
    setEditando(produto)
    setAutorizacaoGerente(false)
    setModalAberto(true)
  }

  async function salvar() {
    setSalvando(true)
    try {
      if (editando) {
        const atualizado = await adminProductsApi.alterar(editando.id, form, autorizacaoGerente)
        setSucesso(`Produto ${atualizado.codigo} atualizado.`)
      } else {
        const criado = await adminProductsApi.cadastrar(form)
        setSucesso(`Produto ${criado.codigo} cadastrado. Registre a entrada em estoque na tela Estoque.`)
      }
      setModalAberto(false)
      await consultar(filtros)
    } catch (erro) {
      setErrosModal([mensagemDoErro(erro)])
    } finally {
      setSalvando(false)
    }
  }

  function abrirModalStatus(produto: AdminProduct) {
    setErros([])
    setSucesso('')
    setErrosModal([])
    setModalStatus(produto)
    setCategoriaStatus('')
    setJustificativa('')
  }

  async function confirmarStatus() {
    if (!modalStatus) {
      return
    }
    try {
      const atualizado = modalStatus.ativo
        ? await adminProductsApi.inativar(modalStatus.id, categoriaStatus, justificativa)
        : await adminProductsApi.ativar(modalStatus.id, categoriaStatus, justificativa)
      setSucesso(`Produto ${atualizado.codigo} ${atualizado.ativo ? 'ativado' : 'inativado'}.`)
      setModalStatus(null)
      await consultar(filtros)
    } catch (erro) {
      setErrosModal([mensagemDoErro(erro)])
    }
  }

  async function executarInativacaoAutomatica() {
    setErros([])
    setSucesso('')
    try {
      const resultado = await adminProductsApi.inativacaoAutomatica()
      setSucesso(
        resultado.produtosInativados.length === 0
          ? 'Nenhum produto atende ao critério de inativação automática.'
          : `${resultado.produtosInativados.length} produto(s) inativado(s) como FORA DE MERCADO: ` +
              resultado.produtosInativados.join('; ') +
              '.'
      )
      await consultar(filtros)
    } catch (erro) {
      setErros([mensagemDoErro(erro)])
    }
  }

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div>
          <p className="eyebrow tracking-luxe">Cadastro</p>
          <h1>Produtos</h1>
        </div>
        <div className="row">
          <button className="btn-outline" onClick={executarInativacaoAutomatica} data-cy="produtos-inativacao-automatica">
            Inativação automática
          </button>
          <button onClick={abrirNovo} disabled={grupos.length === 0} data-cy="produtos-novo">
            Novo produto
          </button>
        </div>
      </div>

      {/* RF0013 / RN0016 */}
      <p className="eyebrow">
        Inativação automática: produtos ativos sem estoque, sem vendas e com valor de venda inferior a{' '}
        {precoMinimoInativacao === null ? 'parâmetro do sistema' : formatBRL(precoMinimoInativacao)} (parâmetro
        do sistema) são inativados como FORA DE MERCADO.
      </p>

      <Feedback erros={erros} sucesso={sucesso} />

      {/* RF0015 - consulta por filtros combinados ou isolados */}
      <form
        className="card"
        style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }}
        onSubmit={(e) => {
          e.preventDefault()
          setErros([])
          consultar(filtros)
        }}
      >
        <p className="eyebrow tracking-luxe">Consultar produtos</p>
        <div className="checkout-subcard__grid">
          <div>
            <label>Nome</label>
            <input value={filtros.nome} onChange={(e) => setFiltro('nome', e.target.value)} data-cy="filtro-nome" />
          </div>
          <div>
            <label>Código</label>
            <input
              value={filtros.codigo}
              onChange={(e) => setFiltro('codigo', e.target.value)}
              placeholder="Ex.: PRD-0001"
            />
          </div>
          <div>
            <label>Marca</label>
            <input value={filtros.marca} onChange={(e) => setFiltro('marca', e.target.value)} />
          </div>
          <div>
            <label>Categoria</label>
            <select value={filtros.categoria} onChange={(e) => setFiltro('categoria', e.target.value)}>
              <option value="">Todas</option>
              {CATEGORIAS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Tipo de produto</label>
            <select value={filtros.tipoProduto} onChange={(e) => setFiltro('tipoProduto', e.target.value)}>
              <option value="">Todos</option>
              {TIPOS_PRODUTO.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Indicação de uso</label>
            <select value={filtros.indicacaoUso} onChange={(e) => setFiltro('indicacaoUso', e.target.value)}>
              <option value="">Todas</option>
              {INDICACOES_USO.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Preço mínimo</label>
            <input type="number" min={0} step="0.01" value={filtros.precoMin} onChange={(e) => setFiltro('precoMin', e.target.value)} />
          </div>
          <div>
            <label>Preço máximo</label>
            <input type="number" min={0} step="0.01" value={filtros.precoMax} onChange={(e) => setFiltro('precoMax', e.target.value)} />
          </div>
          <div>
            <label>Situação</label>
            <select value={filtros.status} onChange={(e) => setFiltro('status', e.target.value as Filtros['status'])}>
              <option value="">Ativos e inativos</option>
              <option value="ativos">Só ativos</option>
              <option value="inativos">Só inativos</option>
            </select>
          </div>
        </div>
        <div className="row" style={{ marginTop: 'var(--space-3)' }}>
          <button type="submit" disabled={consultando} data-cy="filtro-consultar">
            Consultar
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              setFiltros(FILTROS_VAZIOS)
              consultar(FILTROS_VAZIOS)
            }}
          >
            Limpar filtros
          </button>
        </div>
      </form>

      <div style={{ overflowX: 'auto', marginTop: 'var(--space-4)' }}>
        <table className="admin-table" data-cy="produtos-tabela">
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
            {produtos.map((produto) => (
              <tr key={produto.id} data-cy={`produto-${produto.codigo}`}>
                <td>
                  <strong>{produto.nome}</strong>
                  <p className="eyebrow" style={{ margin: 0 }}>
                    {produto.codigo} · {produto.marca} · {produto.tipoProduto}
                  </p>
                </td>
                <td>{produto.categorias.join(', ')}</td>
                <td>{formatBRL(produto.custo)}</td>
                <td className="price">
                  {formatBRL(produto.preco)}
                  <span className="eyebrow" style={{ display: 'block' }}>
                    {produto.grupoPrecificacaoNome} ({produto.margemGrupo}%)
                  </span>
                </td>
                <td style={produto.estoque === 0 ? { color: 'var(--color-danger)' } : undefined}>
                  {produto.estoque}
                  {produto.reservado > 0 && (
                    <span className="eyebrow" style={{ display: 'block' }}>
                      {produto.reservado} reservado(s) · {produto.disponivel} livre(s)
                    </span>
                  )}
                </td>
                <td>
                  <span className={produto.ativo ? 'status-badge status-badge--teal' : 'status-badge status-badge--muted'}>
                    {produto.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                  {produto.motivoStatus && (
                    <span className="eyebrow" style={{ display: 'block' }} title={produto.motivoStatus.justificativa}>
                      {produto.motivoStatus.categoria}
                      {produto.motivoStatus.automatico ? ' (automática)' : ''}
                    </span>
                  )}
                </td>
                <td>
                  <button className="btn-ghost" onClick={() => abrirEdicao(produto)} data-cy="produto-editar">
                    Editar
                  </button>
                  <button className="btn-ghost" onClick={() => abrirModalStatus(produto)} data-cy="produto-status">
                    {produto.ativo ? 'Inativar' : 'Ativar'}
                  </button>
                </td>
              </tr>
            ))}

            {produtos.length === 0 && (
              <tr>
                <td colSpan={7} style={{ color: 'var(--color-muted-foreground)' }}>
                  Nenhum produto encontrado para os filtros informados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalAberto && (
        <Modal
          title={editando ? `Editar produto ${editando.codigo}` : 'Novo produto'}
          onClose={() => setModalAberto(false)}
          footer={
            <>
              <button className="btn-outline" onClick={() => setModalAberto(false)}>
                Cancelar
              </button>
              <button onClick={salvar} disabled={salvando} data-cy="produto-salvar">
                Salvar produto
              </button>
            </>
          }
        >
          <p className="eyebrow tracking-luxe">
            Identificação · {editando ? editando.codigo : 'o código é gerado ao salvar (RNF0021)'}
          </p>

          <div className="checkout-subcard__grid">
            <div>
              <label>Nome</label>
              <input value={form.nome} onChange={(e) => set('nome', e.target.value)} data-cy="produto-nome" />
            </div>
            <div>
              <label>Marca</label>
              <input value={form.marca} onChange={(e) => set('marca', e.target.value)} data-cy="produto-marca" />
            </div>
            <div>
              <label>Fabricante</label>
              <input value={form.fabricante} onChange={(e) => set('fabricante', e.target.value)} />
            </div>
            <div>
              <label>Tipo de produto</label>
              <select value={form.tipoProduto} onChange={(e) => set('tipoProduto', e.target.value)}>
                <option value="">Selecione</option>
                {comAtual(TIPOS_PRODUTO, form.tipoProduto).map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Volume</label>
              <input value={form.volume} placeholder="Ex.: 30 ml" onChange={(e) => set('volume', e.target.value)} />
            </div>
            <div>
              <label>Indicação de uso</label>
              <select value={form.indicacaoUso} onChange={(e) => set('indicacaoUso', e.target.value)}>
                <option value="">Não aplicável</option>
                {comAtual(INDICACOES_USO, form.indicacaoUso).map((item) => (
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
            <textarea
              value={form.descricao}
              onChange={(e) => set('descricao', e.target.value)}
              rows={3}
              style={{ maxWidth: 'none' }}
            />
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
              <input type="number" step="0.1" value={form.dimensoes.altura} onChange={(e) => setDimensao('altura', Number(e.target.value))} />
            </div>
            <div>
              <label>Largura (cm)</label>
              <input type="number" step="0.1" value={form.dimensoes.largura} onChange={(e) => setDimensao('largura', Number(e.target.value))} />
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
              <input type="number" step="1" value={form.dimensoes.peso} onChange={(e) => setDimensao('peso', Number(e.target.value))} />
            </div>
          </div>

          {/* RF0052 / RN0013 / RN0014 - precificação */}
          <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-5)' }}>
            Precificação
          </p>
          <div className="checkout-subcard__grid">
            <div>
              <label>Grupo de precificação</label>
              <select value={form.grupoPrecificacaoId} onChange={(e) => alterarPrecificacao(form.custo, e.target.value)}>
                {grupos.map((grupo) => (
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
                min={0}
                value={form.custo}
                onChange={(e) => alterarPrecificacao(Number(e.target.value), form.grupoPrecificacaoId)}
                data-cy="produto-custo"
              />
            </div>
            <div>
              <label>Valor de venda</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={form.preco}
                disabled={!editando}
                onChange={(e) => set('preco', Number(e.target.value))}
                data-cy="produto-preco"
              />
            </div>
          </div>

          <p className="eyebrow" style={{ marginTop: 'var(--space-3)' }}>
            {editando
              ? `Valor pela margem do grupo: ${formatBRL(precoPelaMargem)} (margem de ${grupoDoForm?.margem ?? 0}%). Margem praticada: ${margemPraticada}%.`
              : `No cadastro o valor de venda é calculado pela margem do grupo: ${formatBRL(precoPelaMargem)}. O estoque entra pela tela Estoque.`}
          </p>

          {/* RN0014 - valor abaixo da margem exige autorização de gerente de vendas */}
          {abaixoDaMargem && (
            <div style={{ marginTop: 'var(--space-3)' }} data-cy="produto-abaixo-margem">
              <p className="error-text" style={{ margin: 0 }}>
                O valor informado está abaixo da margem do grupo de precificação.
              </p>
              {isGerente ? (
                <label className="row" style={{ marginTop: 'var(--space-2)', marginBottom: 0, width: 'auto' }}>
                  <input type="checkbox" checked={autorizacaoGerente} onChange={(e) => setAutorizacaoGerente(e.target.checked)} />
                  Autorizo, como gerente de vendas, o valor abaixo da margem
                </label>
              ) : (
                <p className="eyebrow" style={{ margin: 0 }}>
                  É necessária a autorização de um gerente de vendas para salvar este valor.
                </p>
              )}
            </div>
          )}

          <Feedback erros={errosModal} />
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
              <button onClick={confirmarStatus} data-cy="produto-status-confirmar">
                Confirmar
              </button>
            </>
          }
        >
          <label>Categoria de {modalStatus.ativo ? 'inativação' : 'ativação'}</label>
          <select value={categoriaStatus} onChange={(e) => setCategoriaStatus(e.target.value)} style={{ maxWidth: 'none' }}>
            <option value="">Selecione</option>
            {(modalStatus.ativo ? CATEGORIAS_INATIVACAO : CATEGORIAS_ATIVACAO).map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </select>

          <label>Justificativa</label>
          <input value={justificativa} onChange={(e) => setJustificativa(e.target.value)} style={{ maxWidth: 'none' }} />

          <Feedback erros={errosModal} />
        </Modal>
      )}
    </div>
  )
}

export default AdminProducts
