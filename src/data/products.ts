import type { Product } from '../types'

export const products: Product[] = [
  {
    id: '1',
    nome: 'Batom Matte',
    categoria: 'Maquiagem',
    marca: 'Astarte',
    preco: 29.99,
    estoque: 100,
    ativo: true
  },
{
    id: '2',
    nome: 'Base Líquida',
    categoria: 'Maquiagem',
    marca: 'Astarte',
    preco: 49.99,
    estoque: 50,
    ativo: true
  },
  {
    id: '3',
    nome: 'Protetor Solar FPS 60',
    categoria: 'Skincare',
    marca: 'Astarte',
    preco: 39.99,
    estoque: 75,
    ativo: true
  }
]
