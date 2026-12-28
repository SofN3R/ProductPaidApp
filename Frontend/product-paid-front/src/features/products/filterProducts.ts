import type { Product } from './productsSlice.ts'

export interface ProductFilters {
  search: string
  categoryId: string | null
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function filterProducts(
  products: Product[],
  { search, categoryId }: ProductFilters,
): Product[] {
  const term = normalize(search)

  return products.filter(
    (product) =>
      (categoryId === null || product.categoryId === categoryId) &&
      normalize(`${product.name} ${product.brand} ${product.description}`).includes(term),
  )
}
