import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { noticeDismissed, selectCheckoutNotice, selectCheckoutStep } from '../checkoutSlice.ts'
import { NOTICE_TEXT } from '../noticeText.ts'
import styles from './CheckoutNotice.module.css'

/** Explains on the product page why the checkout ended. */
function CheckoutNotice() {
  const dispatch = useAppDispatch()
  const notice = useAppSelector(selectCheckoutNotice)
  const step = useAppSelector(selectCheckoutStep)

  if (!notice || step !== 'product') return null

  return (
    <div className={styles.notice} role="alert">
      <p>{NOTICE_TEXT[notice]}</p>
      <button
        type="button"
        className={styles.dismiss}
        onClick={() => dispatch(noticeDismissed())}
      >
        Dismiss
      </button>
    </div>
  )
}

export default CheckoutNotice
