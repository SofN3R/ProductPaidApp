import { combineReducers, configureStore } from '@reduxjs/toolkit'
import categoriesReducer from '../features/categories/categoriesSlice.ts'
import checkoutReducer from '../features/checkout/checkoutSlice.ts'
import productsReducer from '../features/products/productsSlice.ts'
import transactionReducer from '../features/transaction/transactionSlice.ts'

const rootReducer = combineReducers({
  products: productsReducer,
  categories: categoriesReducer,
  checkout: checkoutReducer,
  transaction: transactionReducer,
})

export function setupStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  })
}

export type RootState = ReturnType<typeof rootReducer>
export type AppStore = ReturnType<typeof setupStore>
export type AppDispatch = AppStore['dispatch']
