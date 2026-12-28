import { useAppSelector } from './app/hooks.ts'
import { selectCheckoutStep } from './features/checkout/checkoutSlice.ts'
import CheckoutModal from './features/checkout/components/CheckoutModal.tsx'
import ProductsPage from './features/products/components/ProductsPage.tsx'

function App() {
  const step = useAppSelector(selectCheckoutStep)

  return (
    <>
      <ProductsPage />
      {step !== 'product' && <CheckoutModal />}
    </>
  )
}

export default App
