/* Controller do catálogo da loja (consulta - RF0015). Os produtos vêm do
   backend (AppStore.refreshProducts). O cadastro, a alteração, a ativação e
   inativação de produtos (RF0011 a RF0016) e a entrada em estoque (RF0051) são
   feitos pela administração direto na API: ver api/adminCatalogApi.ts. */

import { useAppStore } from './AppStoreContext'
import {
  filterProducts,
  getAvailableStock,
  getCategoriasCadastradas,
  getIndicacoesCadastradas,
  getMarcasCadastradas,
  getTiposCadastrados,
  type ProductFilter,
} from '../models/ProductModel'

export function useCatalogController() {
  const { products } = useAppStore()

  function searchProducts(filtro: ProductFilter) {
    return filterProducts(products, filtro)
  }

  function findProduct(id?: string) {
    return products.find((product) => product.id === id)
  }

  return {
    products,
    searchProducts,
    findProduct,
    getAvailableStock,
    marcas: getMarcasCadastradas(products),
    tipos: getTiposCadastrados(products),
    indicacoes: getIndicacoesCadastradas(products),
    categorias: getCategoriasCadastradas(products),
  }
}
