import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { getJson } from '../../shared/api/httpClient.ts'

export interface Product {
  id: string
  categoryId: string
  name: string
  brand: string
  description: string
  imageUrl: string | null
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

export const fetchProducts = createAsyncThunk<
  Product[],
  void,
  { state: { products: ProductsState } }
>('products/fetch', () => getJson<Product[]>('/products'), {
  condition: (_, { getState }) => getState().products.status !== 'loading',
})

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message ?? 'Unknown error'
      })
  },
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
