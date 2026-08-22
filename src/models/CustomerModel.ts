import type { Customer, Address, CreditCard, Cupom } from './types'

export function findCustomerByCredentials(
  customers: Customer[],
  email: string,
  senha: string
): Customer | undefined {
  const found = customers.find((c) => c.email === email && c.senha === senha)
  if (!found || !found.ativo) {
    return undefined
  }
  return found
}

export function insertCustomer(customers: Customer[], customer: Customer): Customer[] {
  return [...customers, customer]
}

export function applyCustomerUpdate(
  customers: Customer[],
  id: string,
  data: Partial<Customer>
): Customer[] {
  return customers.map((customer) => (customer.id === id ? { ...customer, ...data } : customer))
}

export function applyAddressToCustomers(
  customers: Customer[],
  customerId: string,
  address: Address
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? { ...customer, enderecos: [...customer.enderecos, address] }
      : customer
  )
}

export function applyAddressToLoggedInCustomer(
  loggedInCustomer: Customer | null,
  customerId: string,
  address: Address
): Customer | null {
  if (!loggedInCustomer || loggedInCustomer.id !== customerId) {
    return loggedInCustomer
  }
  return { ...loggedInCustomer, enderecos: [...loggedInCustomer.enderecos, address] }
}

export function toggleCustomerActive(customer: Customer): Partial<Customer> {
  return { ativo: !customer.ativo }
}

export function applyCardToCustomers(
  customers: Customer[],
  customerId: string,
  card: CreditCard
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? { ...customer, cartoes: [...customer.cartoes, card] }
      : customer
  )
}

export function applyCardToLoggedInCustomer(
  loggedInCustomer: Customer | null,
  customerId: string,
  card: CreditCard
): Customer | null {
  if (!loggedInCustomer || loggedInCustomer.id !== customerId) {
    return loggedInCustomer
  }
  return { ...loggedInCustomer, cartoes: [...loggedInCustomer.cartoes, card] }
}

export function markCupomAsUsed(
  customers: Customer[],
  customerId: string,
  cupomId: string[]
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? {
          ...customer,
          cupons: customer.cupons.map((cupom) =>
            cupomId.includes(cupom.id) ? { ...cupom, usado: true } : cupom
          ),
        }
      : customer
  )
}

export function markCupomAsUsedForLoggedInCustomer(
  loggedInCustomer: Customer | null,
  customerId: string,
  cupomId: string[]
): Customer | null {
  if (!loggedInCustomer || loggedInCustomer.id !== customerId) {
    return loggedInCustomer
}
  return {
    ...loggedInCustomer,
    cupons: loggedInCustomer.cupons.map((cupom) =>
      cupomId.includes(cupom.id) ? { ...cupom, usado: true } : cupom
    ),
  }
}

export function addTestCupom(
  loggedInCustomer: Customer | null,
  customerId: string,
  cupom: Cupom
): Customer | null {
  if (!loggedInCustomer || loggedInCustomer.id !== customerId) {
    return loggedInCustomer
  }
  return { ...loggedInCustomer, cupons: [...loggedInCustomer.cupons, cupom] }
  }

export function addTestCupomToCustomer(
  customers: Customer[],
  customerId: string,
  cupom: Cupom
): Customer[] {
  return customers.map((customer) =>
    customer.id === customerId
      ? { ...customer, cupons: [...customer.cupons, cupom] }
      : customer
  )
}




