import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import App from './App.tsx'
import { setupStore } from './app/store.ts'
import { buildProduct } from './test/productFactory.ts'

const shirt = buildProduct()
const dress = buildProduct({
  id: 'product-2',
  categoryId: 'category-2',
  name: 'Bogotá Dress',
  description: 'Long evening dress',
  stockQuantity: 0,
})
const categories = [
  { id: 'category-1', name: 'Shirts', code: 'SHIRTS' },
  { id: 'category-2', name: 'Dresses', code: 'DRESSES' },
]

const fetchMock = jest.fn<Promise<Response>, [string]>()

function mockApi(responses: Record<string, unknown>) {
  fetchMock.mockImplementation((url) =>
    Promise.resolve({
      ok: url in responses,
      status: url in responses ? 200 : 404,
      json: () => Promise.resolve(responses[url]),
    } as Response),
  )
}

function renderApp() {
  const store = setupStore()
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  )
  return { store, user: userEvent.setup() }
}

describe('Product page', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    globalThis.fetch = fetchMock as unknown as typeof fetch
    mockApi({ '/api/products': [shirt, dress], '/api/categories': categories })
  })

  it('shows each product with its price, description and stock', async () => {
    renderApp()
    expect(screen.getByRole('status')).toHaveTextContent('Loading products')

    const card = await screen.findByRole('article', { name: 'Linen Shirt' })
    expect(card).toHaveTextContent('Lightweight summer shirt')
    expect(card).toHaveTextContent(/COP\s189,900/)
    expect(card).toHaveTextContent('3 in stock')
    expect(screen.getByText('2 items')).toBeInTheDocument()
  })

  it('keeps the quantity between one and the stock, then starts the checkout', async () => {
    const { store, user } = renderApp()
    const card = within(await screen.findByRole('article', { name: 'Linen Shirt' }))
    const decrease = card.getByRole('button', { name: 'Decrease quantity' })
    const increase = card.getByRole('button', { name: 'Increase quantity' })

    expect(decrease).toBeDisabled()
    await user.click(increase)
    await user.click(increase)
    expect(increase).toBeDisabled()
    await user.click(decrease)
    await user.click(card.getByRole('button', { name: 'Pay with credit card' }))

    expect(store.getState().checkout).toMatchObject({
      step: 'details',
      productId: 'product-1',
      quantity: 2,
    })
  })

  it('does not allow buying a product without stock', async () => {
    renderApp()
    const card = within(await screen.findByRole('article', { name: 'Bogotá Dress' }))

    expect(card.getByText('Out of stock')).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Increase quantity' })).toBeDisabled()
    expect(card.getByRole('button', { name: 'Pay with credit card' })).toBeDisabled()
  })

  it('searches ignoring case and accents, and can clear the search', async () => {
    const { user } = renderApp()
    await screen.findByRole('article', { name: 'Linen Shirt' })
    const search = screen.getByRole('searchbox', { name: 'Search for a product' })

    await user.type(search, 'BOGOTA')
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('article', { name: 'Bogotá Dress' })).toBeInTheDocument()

    await user.type(search, ' unknown')
    expect(screen.getByText('No products match your search.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('filters by category', async () => {
    const { user } = renderApp()
    await user.click(await screen.findByRole('button', { name: 'Dresses' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('still shows the products when the categories are not available', async () => {
    mockApi({ '/api/products': [shirt] })
    renderApp()

    expect(await screen.findByRole('article', { name: 'Linen Shirt' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Filter by category' })).not.toBeInTheDocument()
  })

  it('lets the customer retry after an error', async () => {
    mockApi({})
    const { user } = renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t load the products')

    mockApi({ '/api/products': [shirt] })
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('article', { name: 'Linen Shirt' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('explains when the store has no products', async () => {
    mockApi({ '/api/products': [] })
    renderApp()

    expect(await screen.findByText('There are no products available yet.')).toBeInTheDocument()
  })
})
