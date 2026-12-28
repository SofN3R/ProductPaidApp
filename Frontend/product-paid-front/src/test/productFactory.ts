import type { Product } from '../features/products/productsSlice.ts'

export function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'product-1',
    categoryId: 'category-1',
    name: 'Linen Shirt',
    brand: 'Acme',
    description: 'Lightweight summer shirt',
    imageUrl: 'https://example.com/shirt.jpg',
    unitPriceCop: 189900,
    stockQuantity: 3,
    isActive: true,
    ...overrides,
  }
}
