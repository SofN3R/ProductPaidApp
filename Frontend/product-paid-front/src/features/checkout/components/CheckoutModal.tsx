import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { formatCop } from '../../../shared/format/formatCop.ts'
import Modal from '../../../shared/ui/Modal.tsx'
import SelectField from '../../../shared/ui/SelectField.tsx'
import TextField from '../../../shared/ui/TextField.tsx'
import { selectProductById } from '../../products/productsSlice.ts'
import {
  checkoutReset,
  deliverySubmitted,
  selectCheckoutProductId,
  selectCheckoutQuantity,
} from '../checkoutSlice.ts'
import {
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
} from '../validation/cardRules.ts'
import {
  emptyCheckoutForm,
  toDeliveryDetails,
  validateCheckoutForm,
} from '../validation/checkoutForm.ts'
import type { CheckoutField } from '../validation/checkoutForm.ts'
import CardBrandLogo from './CardBrandLogo.tsx'
import styles from './CheckoutModal.module.css'

const INSTALLMENTS = Array.from({ length: 36 }, (_, index) => String(index + 1))

function CheckoutModal() {
  const dispatch = useAppDispatch()
  const productId = useAppSelector(selectCheckoutProductId)
  const quantity = useAppSelector(selectCheckoutQuantity)
  const product = useAppSelector((state) => selectProductById(state, productId))

  // Card data lives only here, so it disappears when the modal closes.
  const [values, setValues] = useState(emptyCheckoutForm)
  const [visited, setVisited] = useState<Partial<Record<CheckoutField, boolean>>>({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const errors = validateCheckoutForm(values)
  const brand = detectCardBrand(values.cardNumber)

  const field = (name: CheckoutField) => ({
    name,
    value: values[name],
    error:
      submitAttempted || (visited[name] && values[name] !== '') ? errors[name] : undefined,
    onChange: (value: string) => {
      setValues((current) => ({ ...current, [name]: value }))
      setIsSaved(false)
    },
    onBlur: () => setVisited((current) => ({ ...current, [name]: true })),
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitAttempted(true)

    const [firstInvalid] = Object.keys(errors)
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    dispatch(deliverySubmitted(toDeliveryDetails(values)))
    setIsSaved(true)
  }

  return (
    <Modal title="Checkout" onClose={() => dispatch(checkoutReset())}>
      <form ref={formRef} className={styles.form} noValidate onSubmit={handleSubmit}>
        <div className={styles.content}>
          <fieldset className={styles.section}>
            <legend className={styles.legend}>Card information</legend>
            <div className={styles.fields}>
              <div className={styles.full}>
                <TextField
                  {...field('cardHolder')}
                  label="Name on card"
                  autoComplete="cc-name"
                  maxLength={100}
                />
              </div>
              <div className={styles.full}>
                <TextField
                  {...field('cardNumber')}
                  label="Card number"
                  autoComplete="cc-number"
                  inputMode="numeric"
                  placeholder="0000 0000 0000 0000"
                  format={formatCardNumber}
                  adornment={brand && <CardBrandLogo brand={brand} />}
                />
              </div>
              <TextField
                {...field('expiry')}
                label="Expiry date"
                autoComplete="cc-exp"
                inputMode="numeric"
                placeholder="MM/YY"
                format={formatExpiry}
              />
              <TextField
                {...field('cvc')}
                label="CVC"
                autoComplete="cc-csc"
                inputMode="numeric"
                placeholder="123"
                format={formatCvc}
              />
              <div className={styles.full}>
                <SelectField
                  name="installments"
                  label="Installments"
                  value={values.installments}
                  options={INSTALLMENTS}
                  onChange={field('installments').onChange}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className={styles.section}>
            <legend className={styles.legend}>Delivery information</legend>
            <div className={styles.fields}>
              <div className={styles.full}>
                <TextField
                  {...field('fullName')}
                  label="Full name"
                  autoComplete="shipping name"
                  maxLength={255}
                />
              </div>
              <div className={styles.wide}>
                <TextField
                  {...field('email')}
                  label="Email"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                />
              </div>
              <div className={styles.wide}>
                <TextField
                  {...field('phone')}
                  label="Phone"
                  type="tel"
                  autoComplete="shipping tel"
                  maxLength={20}
                />
              </div>
              <div className={styles.full}>
                <TextField
                  {...field('address')}
                  label="Address"
                  autoComplete="shipping address-line1"
                  maxLength={255}
                />
              </div>
              <div className={styles.full}>
                <TextField
                  {...field('unitDetails')}
                  label="Apartment, floor or unit"
                  autoComplete="shipping address-line2"
                  maxLength={255}
                  required={false}
                />
              </div>
              <div className={styles.full}>
                <TextField
                  {...field('country')}
                  label="Country"
                  autoComplete="shipping country-name"
                  maxLength={100}
                />
              </div>
              <TextField
                {...field('city')}
                label="City"
                autoComplete="shipping address-level2"
                maxLength={100}
              />
              <TextField
                {...field('department')}
                label="Department"
                autoComplete="shipping address-level1"
                maxLength={100}
              />
              <div className={styles.wide}>
                <TextField
                  {...field('locality')}
                  label="Locality"
                  autoComplete="shipping address-level3"
                  maxLength={100}
                  required={false}
                />
              </div>
              <div className={styles.wide}>
                <TextField
                  {...field('postalCode')}
                  label="Postal code"
                  autoComplete="shipping postal-code"
                  maxLength={10}
                  required={false}
                />
              </div>
            </div>
          </fieldset>
        </div>

        <footer className={styles.footer}>
          <p className={styles.saved} role="status">
            {isSaved && 'Your details are complete.'}
          </p>
          {product && (
            <p className={styles.subtotal}>
              <span className={styles.item}>
                {quantity} × {product.name}
              </span>
              <strong>{formatCop(product.unitPriceCop * quantity)}</strong>
            </p>
          )}
          <button type="submit" className={styles.submit}>
            Continue
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export default CheckoutModal
