/* Controller de catálogo e estoque.
   RF0011 a RF0016, RF0051 a RF0054, RN0011 a RN0017, RN0050 a RN0062. */

import { useAppStore } from './AppStoreContext'
import type { Product } from '../models/types'
import {
  applyAutoInactivation,
  applyProductStatusChange,
  applyProductUpdate,
  filterProducts,
  getAvailableStock,
  getCategoriasCadastradas,
  getIndicacoesCadastradas,
  getMarcasCadastradas,
  getTiposCadastrados,
  insertProduct,
  validateProduct,
  type ProductFilter,
} from '../models/ProductModel'
import { calculateSalePrice, validatePriceChange } from '../models/PricingModel'
import {
  applyStockEntry,
  createStockEntry,
  validateStockEntry,
  type StockEntryInput,
} from '../models/StockModel'
import { getProductsWithSales } from '../models/AnalyticsModel'
import type { ActionResult } from './useSessionController'

const sucesso = (mensagem?: string): ActionResult => ({ ok: true, erros: [], mensagem })
const falha = (erros: string[]): ActionResult => ({ ok: false, erros })

export function useCatalogController() {
  const { products, setProducts, stockEntries, setStockEntries, orders, systemParams, log } =
    useAppStore()

  /* RF0011 + RN0011 + RN0013 */
  function addProduct(product: Product): ActionResult {
    const pendentes = validateProduct(product)
    if (pendentes.length > 0) {
      return falha([`Campos obrigatórios pendentes: ${pendentes.join(', ')}.`])
    }

    const preco = calculateSalePrice(product.custo, product.grupoPrecificacaoId)
    const novo: Product = { ...product, preco }

    setProducts((prev) => insertProduct(prev, novo))
    log('Produto', 'INSERCAO', `Cadastro do produto ${novo.nome} (${novo.codigo})`, {
      id: novo.id,
      preco: novo.preco,
    })

    return sucesso('Produto cadastrado.')
  }

  /* RF0014 + RN0014 - alteração com validação da margem do grupo de precificação */
  function updateProduct(
    id: string,
    data: Product,
    autorizadoPorGerente = false
  ): ActionResult {
    const pendentes = validateProduct(data)
    if (pendentes.length > 0) {
      return falha([`Campos obrigatórios pendentes: ${pendentes.join(', ')}.`])
    }

    const validacao = validatePriceChange(
      data.preco,
      data.custo,
      data.grupoPrecificacaoId,
      autorizadoPorGerente
    )

    if (!validacao.valido) {
      return falha([validacao.mensagem!])
    }

    setProducts((prev) => applyProductUpdate(prev, id, data))
    log('Produto', 'ALTERACAO', `Alteração do produto ${data.nome} (${data.codigo})`, {
      id,
      preco: data.preco,
      autorizadoPorGerente: validacao.precisaAutorizacao,
    })

    return sucesso(
      validacao.precisaAutorizacao
        ? 'Produto atualizado com autorização de gerente para valor abaixo da margem.'
        : 'Produto atualizado.'
    )
  }

  /* RF0012 / RF0016 + RN0015 / RN0017 - ativação e inativação com motivo */
  function changeProductStatus(
    id: string,
    ativo: boolean,
    categoria: string,
    justificativa: string
  ): ActionResult {
    if (!categoria) {
      return falha(['Selecione a categoria de ' + (ativo ? 'ativação.' : 'inativação.')])
    }
    if (!justificativa.trim()) {
      return falha(['Informe a justificativa.'])
    }

    setProducts((prev) => applyProductStatusChange(prev, id, ativo, categoria, justificativa))
    log(
      'Produto',
      'ALTERACAO',
      `${ativo ? 'Ativação' : 'Inativação'} do produto ${id}`,
      { id, ativo, categoria, justificativa }
    )

    return sucesso(ativo ? 'Produto ativado.' : 'Produto inativado.')
  }

  /* RF0013 + RN0016 - inativação automática pelo parâmetro do sistema */
  function runAutoInactivation(): { afetados: number; mensagem: string } {
    const comVenda = getProductsWithSales(orders)
    const resultado = applyAutoInactivation(products, systemParams.precoMinimoInativacao, comVenda)

    if (resultado.afetados.length === 0) {
      return {
        afetados: 0,
        mensagem: 'Nenhum produto atende ao critério de inativação automática.',
      }
    }

    setProducts(resultado.products)
    log(
      'Produto',
      'ALTERACAO',
      `Inativação automática de ${resultado.afetados.length} produto(s)`,
      resultado.afetados.map((product) => ({ id: product.id, codigo: product.codigo }))
    )

    return {
      afetados: resultado.afetados.length,
      mensagem: `${resultado.afetados.length} produto(s) inativado(s) automaticamente e categorizado(s) como FORA DE MERCADO.`,
    }
  }

  /* RF0051 + RN0050 / RN0051 / RN0061 / RN0062 / RNF0064 */
  function registerStockEntry(entrada: StockEntryInput): ActionResult {
    const erros = validateStockEntry(entrada)
    if (erros.length > 0) {
      return falha(erros)
    }

    const registro = createStockEntry(entrada)
    setStockEntries((prev) => [registro, ...prev])
    setProducts((prev) => applyStockEntry(prev, registro))

    const produto = products.find((item) => item.id === entrada.productId)
    log('Estoque', 'INSERCAO', `Entrada de ${entrada.quantidade} item(ns) em ${produto?.nome ?? ''}`, registro)

    return sucesso('Entrada registrada. O valor de venda foi recalculado pelo maior custo.')
  }

  function searchProducts(filtro: ProductFilter) {
    return filterProducts(products, filtro)
  }

  function findProduct(id?: string) {
    return products.find((product) => product.id === id)
  }

  function getProductStockEntries(productId: string) {
    return stockEntries.filter((entry) => entry.productId === productId)
  }

  return {
    products,
    stockEntries,
    addProduct,
    updateProduct,
    changeProductStatus,
    runAutoInactivation,
    registerStockEntry,
    searchProducts,
    findProduct,
    getProductStockEntries,
    getAvailableStock,
    marcas: getMarcasCadastradas(products),
    tipos: getTiposCadastrados(products),
    indicacoes: getIndicacoesCadastradas(products),
    categorias: getCategoriasCadastradas(products),
  }
}
