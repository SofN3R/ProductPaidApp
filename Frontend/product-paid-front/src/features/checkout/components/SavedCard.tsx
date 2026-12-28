import type { TokenizedCard } from '../checkoutSlice.ts'
import CardSummary from './CardSummary.tsx'
import styles from './CheckoutModal.module.css'

interface SavedCardProps {
  card: TokenizedCard
  disabled: boolean
  onDiscard: () => void
}

/** Replaces the card fields once the card has a token, so it is not typed twice. */
function SavedCard({ card, disabled, onDiscard }: SavedCardProps) {
  return (
    <fieldset className={styles.section} disabled={disabled}>
      <legend className={styles.legend}>Card information</legend>
      <div className={styles.savedCard}>
        <CardSummary card={card} />
        <button type="button" className={styles.textButton} onClick={onDiscard}>
          Use another card
        </button>
      </div>
    </fieldset>
  )
}

export default SavedCard
