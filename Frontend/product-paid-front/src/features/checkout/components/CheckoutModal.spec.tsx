import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import App from '../../../App.tsx'
import { setupStore } from '../../../app/store.ts'
import { buildProduct } from '../../../test/productFactory.ts'

const CARD_NUMBER = '4242424242424242'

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

  it('explains that other card brands are not accepted', async () => {
    const { user } = await openCheckout()
    const cardNumber = screen.getByRole('textbox', { name: 'Card number' })
    await user.type(cardNumber, '378282246310005')
    await user.tab()

    expect(cardNumber).toHaveAccessibleDescription('We only accept Visa and Mastercard')
  })

  it('does not continue with missing data and focuses the first error', async () => {
    const { store, user } = await openCheckout()
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    const cardHolder = screen.getByRole('textbox', { name: 'Name on card' })
    expect(cardHolder).toHaveFocus()
    expect(cardHolder).toBeInvalid()
    expect(store.getState().checkout.delivery).toBeNull()
  })
})
