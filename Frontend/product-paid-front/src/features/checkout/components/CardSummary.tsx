import type { TokenizedCard } from '../checkoutSlice.ts'
import type { CardBrand } from '../validation/cardRules.ts'
import CardBrandLogo from './CardBrandLogo.tsx'

const LOGO_BY_BRAND: Partial<Record<string, CardBrand>> = {
  VISA: 'visa',
  MASTERCARD: 'mastercard',
}

function CardSummary({ card }: { card: TokenizedCard }) {
  const logo = LOGO_BY_BRAND[card.brand.toUpperCase()]

  return (
    <>
      {logo && <CardBrandLogo brand={logo} />}
      <p>
        Ending in {card.lastFour} · {card.installments}{' '}
        {card.installments === 1 ? 'installment' : 'installments'}
      </p>
    </>
  )
}

export default CardSummary
