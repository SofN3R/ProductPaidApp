import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import App from '../../../App.tsx'
import { setupStore } from '../../../app/store.ts'
import { buildProduct } from '../../../test/productFactory.ts'

const CARD_NUMBER = '4242424242424242'
const nextYear = String((new Date().getFullYear() + 1) % 100).padStart(2, '0')

async function openCheckout() {
  const store = setupStore()
  const user = userEvent.setup()
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  )
  await user.click(await screen.findByRole('button', { name: 'Pay with credit card' }))
  return { store, user }
}

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  const entries: [string, string][] = [
    ['Name on card', 'Ana Gomez'],
    ['Card number', CARD_NUMBER],
    ['Expiry date', `12${nextYear}`],
    ['CVC', '987'],
    ['Full name', 'Ana Gomez'],
    ['Email', 'ana@example.com'],
    ['Phone', '300 123 4567'],
    ['Address', 'Calle 1 # 2-3'],
    ['City', 'Bogotá'],
    ['Department', 'Cundinamarca'],
  ]
  for (const [label, value] of entries) {
    await user.type(screen.getByRole('textbox', { name: label }), value)
  }
}

describe('Checkout modal', () => {
  beforeEach(() => {
    globalThis.fetch = jest.fn((url: string) =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(url.endsWith('/products') ? [buildProduct()] : []),
      } as Response),
    ) as unknown as typeof fetch
  })

  it('opens with the card and delivery forms and the chosen product', async () => {
    await openCheckout()

    const dialog = screen.getByRole('dialog', { name: 'Checkout' })
    expect(screen.getByRole('group', { name: 'Card information' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Delivery information' })).toBeInTheDocument()
    expect(dialog).toHaveTextContent('1 × Linen Shirt')
  })

  it('closes and forgets everything that was typed', async () => {
    const { store, user } = await openCheckout()
    await user.type(screen.getByRole('textbox', { name: 'Card number' }), CARD_NUMBER)
    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(store.getState().checkout.step).toBe('product')

    await user.click(screen.getByRole('button', { name: 'Pay with credit card' }))
    expect(screen.getByRole('textbox', { name: 'Card number' })).toHaveValue('')
  })

  it('shows the logo of the card brand while typing', async () => {
    const { user } = await openCheckout()
    const cardNumber = screen.getByRole('textbox', { name: 'Card number' })

    await user.type(cardNumber, '42424')
    expect(cardNumber).toHaveValue('4242 4')
    expect(screen.getByRole('img', { name: 'Visa' })).toBeInTheDocument()

    await user.clear(cardNumber)
    await user.type(cardNumber, '55')
    expect(screen.getByRole('img', { name: 'Mastercard' })).toBeInTheDocument()
  })

  it('shows an error after leaving a field with a wrong value', async () => {
    const { user } = await openCheckout()
    const cardNumber = screen.getByRole('textbox', { name: 'Card number' })
    await user.type(cardNumber, '4242')
    expect(cardNumber).toBeValid()

    await user.tab()
    expect(cardNumber).toHaveAccessibleDescription('Enter a valid card number')
  })

  it('does not continue with missing data and focuses the first error', async () => {
    const { store, user } = await openCheckout()
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    const cardHolder = screen.getByRole('textbox', { name: 'Name on card' })
    expect(cardHolder).toHaveFocus()
    expect(cardHolder).toBeInvalid()
    expect(store.getState().checkout.delivery).toBeNull()
  })

  it('saves the delivery but never the card data', async () => {
    const { store, user } = await openCheckout()
    await fillForm(user)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Installments' }), '3')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByText('Your details are complete.')).toBeInTheDocument()
    const { checkout } = store.getState()
    expect(checkout.customer).toEqual({ email: 'ana@example.com', phoneNumber: '3001234567' })
    expect(checkout.delivery).toMatchObject({ city: 'Bogotá', country: 'Colombia' })
    expect(checkout.card).toBeNull()

    const savedState = JSON.stringify(store.getState())
    expect(savedState).not.toContain(CARD_NUMBER)
    expect(savedState).not.toContain('4242 4242')
    expect(savedState).not.toContain(`12/${nextYear}`)
    expect(savedState).not.toContain('987')
  }, 15000)
})
