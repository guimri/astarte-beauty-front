/* Máscaras e formatações de apresentação usadas pelas Views. */

export function maskCPF(value: string) {
  const numbers = value.replace(/\D/g, '').slice(0, 11)

  return numbers
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d{1,2})$/, '$1.$2.$3-$4')
}

export function maskPhone(value: string) {
  return value
    .replace(/\D/g, '')
    .slice(0, 9)
    .replace(/^(\d{5})(\d)/, '$1-$2')
}

export function maskDDD(value: string) {
  return value.replace(/\D/g, '').slice(0, 2)
}

export function maskCEP(value: string) {
  return value
    .replace(/\D/g, '')
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, '$1-$2')
}

export function maskCardNumber(value: string) {
  return value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function maskValidade(value: string) {
  return value
    .replace(/\D/g, '')
    .slice(0, 6)
    .replace(/^(\d{2})(\d)/, '$1/$2')
}

export function formatBRL(valor: number) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR')
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('pt-BR')
}

export function lastDigits(numero: string) {
  return numero.replace(/\D/g, '').slice(-4)
}
