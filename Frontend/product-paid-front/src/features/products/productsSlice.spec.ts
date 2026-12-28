import { setupStore } from '../../app/store.ts'
import {
  selectProductById,
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from './productsSlice.ts'
import type { Product } from './productsSlice.ts'

const product: Product = {
  id: 'product-1',
  categoryId: 'category-1',
  name: 'Wireless Headphones',
  brand: 'Acme',
  description: 'Bluetooth headphones',
  imageUrl: 'https://example.com/headphones.jpg',
  unitPriceCop: 189900,
  stockQuantity: 12,
  isActive: true,
}

describe('productsSlice', () => {
  it('starts idle and empty', () => {
    const state = setupStore().getState()

    expect(selectProducts(state)).toEqual([])
    expect(selectProductsStatus(state)).toBe('idle')
    expect(selectProductsError(state)).toBeNull()
  })

  it('finds a product by id', () => {
    const state = setupStore({
      products: { items: [product], status: 'succeeded', error: null },
    }).getState()

    expect(selectProductById(state, 'product-1')).toEqual(product)
    expect(selectProductById(state, 'unknown')).toBeUndefined()
    expect(selectProductById(state, null)).toBeUndefined()
  })
})
