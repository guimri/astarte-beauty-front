/* Formatação monetária brasileira compartilhada pelos Models (RNF0044 do
   gráfico gerencial e mensagens geradas pelo sistema). */

export function formatCurrencyBRL(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
