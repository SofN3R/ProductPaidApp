import { createSlice } from '@reduxjs/toolkit'

export interface Product {
  id: string
  categoryId: string
  name: string
  brand: string
  description: string
  imageUrl: string
  unitPriceCop: number
  stockQuantity: number
  isActive: boolean
}

export type ProductsStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface ProductsState {
  items: Product[]
  status: ProductsStatus
  error: string | null
}

const initialState: ProductsState = {
  items: [],
  status: 'idle',
  error: null,
}

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  selectors: {
    selectProducts: (state) => state.items,
    selectProductsStatus: (state) => state.status,
    selectProductsError: (state) => state.error,
    selectProductById: (state, productId: string | null) =>
      state.items.find((product) => product.id === productId),
  },
})

export const {
  selectProducts,
  selectProductsStatus,
  selectProductsError,
  selectProductById,
} = productsSlice.selectors

export default productsSlice.reducer
