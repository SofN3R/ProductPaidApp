import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { formatCop } from '../../../shared/format/formatCop.ts'
import SelectField from '../../../shared/ui/SelectField.tsx'
import TextField from '../../../shared/ui/TextField.tsx'
import { ApiError } from '../../../shared/api/httpClient.ts'
import { fetchProducts, selectProductById } from '../../products/productsSlice.ts'
import { CardTokenizationError, tokenizeCard } from '../api/tokenizeCard.ts'
import {
  cardDiscarded,
  cardTokenized,
  checkoutInterrupted,
  deliverySubmitted,
  formEdited,
  selectCheckoutCard,
  selectCheckoutForm,
  selectCheckoutNotice,
  selectCheckoutProductId,
  selectCheckoutQuantity,
} from '../checkoutSlice.ts'
import { NOTICE_TEXT } from '../noticeText.ts'
import { placeOrder } from '../placeOrder.ts'
import {
  MAX_INSTALLMENTS,
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
} from '../validation/cardRules.ts'
import {
  emptyCardForm,
  isCardField,
  validateCheckoutForm,
} from '../validation/checkoutForm.ts'
import type { CheckoutField } from '../validation/checkoutForm.ts'
import CardBrandLogo from './CardBrandLogo.tsx'
import SavedCard from './SavedCard.tsx'
import styles from './CheckoutModal.module.css'

const INSTALLMENTS = Array.from({ length: MAX_INSTALLMENTS }, (_, index) => String(index + 1))

function describeFailure(error: unknown): string {
  if (error instanceof CardTokenizationError) {
    return error.reason === 'rejected'
      ? 'Your card details weren’t accepted. Check them and try again.'
      : 'We couldn’t reach the payment service. You haven’t been charged. Please try again.'
  }
  if (error instanceof ApiError && error.status === 400) return NOTICE_TEXT.detailsRejected
  return 'We couldn’t create your order. You haven’t been charged. Please try again.'
}

function CheckoutDetails() {
  const dispatch = useAppDispatch()
  const productId = useAppSelector(selectCheckoutProductId)
  const quantity = useAppSelector(selectCheckoutQuantity)
  const product = useAppSelector((state) => selectProductById(state, productId))

  const form = useAppSelector(selectCheckoutForm)
  const savedCard = useAppSelector(selectCheckoutCard)
  const notice = useAppSelector(selectCheckoutNotice)

  // Card data lives only here: it goes away with the token or when the modal closes.
  const [card, setCard] = useState(emptyCardForm)
  const [visited, setVisited] = useState<Partial<Record<CheckoutField, boolean>>>({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const submission = useRef<AbortController | null>(null)

  useEffect(() => () => submission.current?.abort(), [])

  const values = { ...form, ...card }
  const errors = validateCheckoutForm(values, savedCard !== null)
  // This one only informs, so it goes next to the card and not with the errors.
  const isCardMissing = notice === 'cardNotSaved'
  const message = failure ?? (notice && !isCardMissing ? NOTICE_TEXT[notice] : null)
  const brand = detectCardBrand(values.cardNumber)

  const field = (name: CheckoutField) => ({
    name,
    value: values[name],
    error:
      submitAttempted || (visited[name] && values[name] !== '') ? errors[name] : undefined,
    onChange: (value: string) => {
      if (isCardField(name)) setCard((current) => ({ ...current, [name]: value }))
      else dispatch(formEdited({ [name]: value }))
    },
    onBlur: () => setVisited((current) => ({ ...current, [name]: true })),
  })

  const submitDetails = async () => {
    const controller = new AbortController()
    submission.current = controller
    setIsSubmitting(true)
    setFailure(null)
    dispatch(deliverySubmitted())

    try {
      if (!savedCard) {
        const tokenizedCard = await tokenizeCard(
          {
            number: card.cardNumber,
            cvc: card.cvc,
            expiry: card.expiry,
            holder: card.cardHolder,
          },
          Number(form.installments),
          controller.signal,
        )
        if (controller.signal.aborted) return
        setCard(emptyCardForm)
        dispatch(cardTokenized(tokenizedCard))
      }
      await dispatch(placeOrder())
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        dispatch(checkoutInterrupted('productUnavailable'))
        void dispatch(fetchProducts())
        return
      }
      setFailure(describeFailure(error))
    }
    setIsSubmitting(false)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    setSubmitAttempted(true)

    const [firstInvalid] = Object.keys(errors)
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setSubmitAttempted(false)
    void submitDetails()
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={handleSubmit}>
      <div className={styles.content}>
        {isCardMissing && (
          <p className={styles.info} role="status">
            {NOTICE_TEXT.cardNotSaved}
          </p>
        )}
        {savedCard ? (
          <SavedCard
            card={savedCard}
            disabled={isSubmitting}
            onDiscard={() => dispatch(cardDiscarded())}
          />
        ) : (
          <fieldset className={styles.section} disabled={isSubmitting}>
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
        )}

        <fieldset className={styles.section} disabled={isSubmitting}>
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
        {message && (
          <p className={styles.error} role="alert">
            {message}
          </p>
        )}
        {product && (
          <p className={styles.subtotal}>
            <span className={styles.item}>
              {quantity} × {product.name}
            </span>
            <strong>{formatCop(product.unitPriceCop * quantity)}</strong>
          </p>
        )}
        {/* Not `disabled`: that would lose the focus, needed to try again after an error. */}
        <button type="submit" className={styles.submit} aria-disabled={isSubmitting}>
          {isSubmitting ? 'Processing…' : failure ? 'Try again' : 'Continue'}
        </button>
      </footer>
    </form>
  )
}

export default CheckoutDetails
