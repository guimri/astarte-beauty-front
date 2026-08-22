import type { Customer, Address } from './types'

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
