import type { CardBrand } from '../validation/cardRules.ts'

function CardBrandLogo({ brand }: { brand: CardBrand }) {
  if (brand === 'visa') {
    return (
      <svg viewBox="0 0 48 30" width={48} height={30} role="img" aria-label="Visa">
        <rect width={48} height={30} rx={4} fill="#1a1f71" />
        <text
          x={24}
          y={20.5}
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize={15}
          fontStyle="italic"
          fontWeight={700}
          fill="#fff"
        >
          VISA
        </text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 48 30" width={48} height={30} role="img" aria-label="Mastercard">
      <rect width={48} height={30} rx={4} fill="#251a3d" />
      <circle cx={19} cy={15} r={9} fill="#eb001b" />
      <circle cx={29} cy={15} r={9} fill="#f79e1b" />
      <path d="M24 7.5a9 9 0 0 1 0 15a9 9 0 0 1 0-15z" fill="#ff5f00" />
    </svg>
  )
}

export default CardBrandLogo
