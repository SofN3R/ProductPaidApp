import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { getJson } from '../../shared/api/httpClient.ts'

export interface Category {
  id: string
  name: string
  code: string
}

export interface CategoriesState {
  items: Category[]
}

const initialState: CategoriesState = { items: [] }

export const fetchCategories = createAsyncThunk('categories/fetch', () =>
  getJson<Category[]>('/categories'),
)

// Categories only power an optional filter, so a failed request leaves the list
// empty and the page keeps working without the filter.
const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchCategories.fulfilled, (state, action) => {
      state.items = action.payload
    })
  },
  selectors: {
    selectCategories: (state) => state.items,
  },
})

export const { selectCategories } = categoriesSlice.selectors

export default categoriesSlice.reducer
