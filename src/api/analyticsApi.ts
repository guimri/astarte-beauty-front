import { http } from './http'

/* Espelha o AnaliseVendasResponse do backend (RF0055, RNF0043).
   meses: "AAAA-MM", do mês da data de início ao da data de fim;
   series: uma linha por categoria, com um valor para cada mês, na mesma ordem. */
export type AnaliseVendas = {
  inicio: string
  fim: string
  meses: string[]
  series: { categoria: string; valores: number[] }[]
}

export type PontoDoGrafico = {
  mes: string // AAAA-MM
  mesAno: string // MM/AAAA, rótulo do eixo X (RNF0043)
  [categoria: string]: string | number
}

export function rotuloMes(mes: string): string {
  const [ano, numero] = mes.split('-')
  return `${numero}/${ano}`
}

/* Converte a resposta em um ponto por mês, com o valor de cada categoria, como o recharts espera */
export function toPontosDoGrafico(analise: AnaliseVendas): PontoDoGrafico[] {
  return analise.meses.map((mes, indice) => {
    const ponto: PontoDoGrafico = { mes, mesAno: rotuloMes(mes) }
    analise.series.forEach((serie) => {
      ponto[serie.categoria] = Number(serie.valores[indice])
    })
    return ponto
  })
}

export const analyticsApi = {
  /* RF0055 a RF0057 - restrito ao perfil ADMINISTRADOR */
  consultar: (inicio: string, fim: string, categorias: string[]) => {
    const params = new URLSearchParams({ inicio, fim })
    categorias.forEach((categoria) => params.append('categorias', categoria))
    return http.get<AnaliseVendas>(`/api/admin/analise/vendas?${params.toString()}`)
  },

  categorias: () => http.get<string[]>('/api/admin/analise/categorias'),
}
