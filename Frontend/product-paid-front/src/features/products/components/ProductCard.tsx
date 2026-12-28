import { useId, useState } from 'react'
import { formatCop } from '../../../shared/format/formatCop.ts'
import type { Product } from '../productsSlice.ts'
import QuantityStepper from './QuantityStepper.tsx'
import styles from './ProductCard.module.css'

interface ProductCardProps {
  product: Product
  priority: boolean
  onPay: (productId: string, quantity: number) => void
}

function ProductCard({ product, priority, onPay }: ProductCardProps) {
  const nameId = useId()
  const [selectedQuantity, setSelectedQuantity] = useState(1)
  const [imageFailed, setImageFailed] = useState(false)

  const isOutOfStock = product.stockQuantity === 0
  // Stock can shrink after a reload, so the choice never exceeds what is left.
  const quantity = Math.max(1, Math.min(selectedQuantity, product.stockQuantity))

  return (
    <article className={styles.card} aria-labelledby={nameId}>
      <div className={styles.media}>
        {!product.imageUrl || imageFailed ? (
          <div className={styles.imageFallback}>
            <img
              className={styles.fallbackIcon}
              src="/dress.png"
              alt=""
              width={96}
              height={96}
            />
            <span>Image unavailable</span>
          </div>
        ) : (
          <img
            className={styles.image}
            src={product.imageUrl}
            alt={product.name}
            width={400}
            height={400}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        )}
      </div>

      <div className={styles.body}>
        <h2 id={nameId} className={styles.name}>
          {product.name}
        </h2>
        <p className={styles.description}>{product.description}</p>
        <p className={styles.price}>{formatCop(product.unitPriceCop)}</p>
        <p className={isOutOfStock ? styles.outOfStock : styles.stock}>
          {isOutOfStock ? 'Out of stock' : `${product.stockQuantity} in stock`}
        </p>

        <div className={styles.actions}>
          <QuantityStepper
            label={`Quantity of ${product.name}`}
            value={quantity}
            max={product.stockQuantity}
            onChange={setSelectedQuantity}
          />
          <button
            type="button"
            className={styles.payButton}
            aria-describedby={nameId}
            disabled={isOutOfStock}
            onClick={() => onPay(product.id, quantity)}
          >
            Pay with credit card
          </button>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
