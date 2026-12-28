import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { fetchCategories, selectCategories } from '../../categories/categoriesSlice.ts'
import { checkoutStarted } from '../../checkout/checkoutSlice.ts'
import CheckoutNotice from '../../checkout/components/CheckoutNotice.tsx'
import { filterProducts } from '../filterProducts.ts'
import { fetchProducts, selectProducts, selectProductsStatus } from '../productsSlice.ts'
import CategoryFilter from './CategoryFilter.tsx'
import ProductCard from './ProductCard.tsx'
import styles from './ProductsPage.module.css'

const SKELETON_KEYS = ['a', 'b', 'c', 'd']
const PRIORITY_IMAGES = 4

function ProductsPage() {
  const dispatch = useAppDispatch()
  const products = useAppSelector(selectProducts)
  const status = useAppSelector(selectProductsStatus)
  const categories = useAppSelector(selectCategories)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)

  useEffect(() => {
    void dispatch(fetchProducts())
    void dispatch(fetchCategories())
  }, [dispatch])

  const visibleProducts = filterProducts(products, { search, categoryId })
  const hasProducts = products.length > 0
  const isFirstLoad = !hasProducts && (status === 'idle' || status === 'loading')

  const clearFilters = () => {
    setSearch('')
    setCategoryId(null)
  }

  const startCheckout = (productId: string, quantity: number) => {
    dispatch(checkoutStarted({ productId, quantity }))
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <p className={styles.brand}>
            <img className={styles.logo} src="/dress.png" alt="" width={48} height={48} />
            Product Store
          </p>
          <input
            type="search"
            className={styles.search}
            aria-label="Search for a product"
            placeholder="Search for a product"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </header>

      <main className={styles.main}>
        <CheckoutNotice />

        {categories.length > 0 && (
          <CategoryFilter
            categories={categories}
            selectedId={categoryId}
            onSelect={setCategoryId}
          />
        )}

        <div className={styles.heading}>
          <h1>Products</h1>
          <p className={styles.count} role="status">
            {isFirstLoad && 'Loading products…'}
            {hasProducts &&
              `${visibleProducts.length} ${visibleProducts.length === 1 ? 'item' : 'items'}`}
          </p>
        </div>

        {status === 'failed' && (
          <div className={styles.message} role="alert">
            <p>We couldn’t load the products. Please try again.</p>
            <button
              type="button"
              className={styles.messageButton}
              onClick={() => void dispatch(fetchProducts())}
            >
              Try again
            </button>
          </div>
        )}

        {status === 'succeeded' && !hasProducts && (
          <p className={styles.message}>There are no products available yet.</p>
        )}

        {hasProducts && visibleProducts.length === 0 && (
          <div className={styles.message}>
            <p>No products match your search.</p>
            <button type="button" className={styles.messageButton} onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}

        {isFirstLoad && (
          <div className={styles.grid} aria-hidden="true">
            {SKELETON_KEYS.map((key) => (
              <div key={key} className={styles.skeleton} />
            ))}
          </div>
        )}

        {visibleProducts.length > 0 && (
          <ul className={styles.grid}>
            {visibleProducts.map((product, index) => (
              <li key={product.id} className={styles.item}>
                <ProductCard
                  product={product}
                  priority={index < PRIORITY_IMAGES}
                  onPay={startCheckout}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}

export default ProductsPage
