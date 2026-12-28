import { render, screen } from '@testing-library/react'
import App from './App.tsx'

describe('App', () => {
  it('shows the store header and the products heading', () => {
    render(<App />)

    expect(screen.getByRole('banner')).toHaveTextContent('Product Store')
    expect(screen.getByRole('heading', { name: 'Products' })).toBeInTheDocument()
  })
})
