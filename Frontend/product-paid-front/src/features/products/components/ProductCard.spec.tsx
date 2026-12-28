import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { buildProduct } from '../../../test/productFactory.ts'
import ProductCard from './ProductCard.tsx'

describe('ProductCard', () => {
  it.each([null, ''])('shows the default image when the url is %p', (imageUrl) => {
    render(
      <ProductCard product={buildProduct({ imageUrl })} priority={false} onPay={jest.fn()} />,
    )

    expect(screen.getByText('Image unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Linen Shirt' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pay with credit card' })).toBeEnabled()
  })

  it('replaces a broken image with the default one', () => {
    render(<ProductCard product={buildProduct()} priority={false} onPay={jest.fn()} />)
    fireEvent.error(screen.getByRole('img', { name: 'Linen Shirt' }))

    expect(screen.getByText('Image unavailable')).toBeInTheDocument()
  })

  it('lowers the chosen quantity when the stock shrinks', async () => {
    const user = userEvent.setup()
    const onPay = jest.fn()
    const { rerender } = render(
      <ProductCard product={buildProduct()} priority onPay={onPay} />,
    )
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }))
    rerender(
      <ProductCard product={buildProduct({ stockQuantity: 1 })} priority onPay={onPay} />,
    )
    await user.click(screen.getByRole('button', { name: 'Pay with credit card' }))

    expect(onPay).toHaveBeenCalledWith('product-1', 1)
  })
})
