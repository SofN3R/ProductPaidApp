import type { AcceptanceContracts } from '../../transaction/api/payments.ts'
import sharedStyles from './CheckoutModal.module.css'
import styles from './OrderSummary.module.css'

export interface Acceptance {
  terms: boolean
  personalData: boolean
}

interface AcceptanceFieldsProps {
  contracts: AcceptanceContracts | null
  hasFailed: boolean
  accepted: Acceptance
  disabled: boolean
  onChange: (accepted: Acceptance) => void
  onRetry: () => void
}

function AcceptanceFields(props: AcceptanceFieldsProps) {
  const { contracts, hasFailed, accepted, disabled, onChange, onRetry } = props

  if (hasFailed) {
    return (
      <div role="alert">
        <p>We couldn’t load the terms you need to accept before paying.</p>
        <button type="button" className={sharedStyles.textButton} onClick={onRetry}>
          Load them again
        </button>
      </div>
    )
  }

  if (!contracts) {
    return (
      <p className={styles.muted} role="status">
        Loading the terms…
      </p>
    )
  }

  return (
    <fieldset className={styles.acceptance} disabled={disabled} aria-label="Terms">
      <label className={styles.option}>
        <input
          type="checkbox"
          checked={accepted.terms}
          onChange={(event) => onChange({ ...accepted, terms: event.target.checked })}
        />
        <span>
          I have read and accept the{' '}
          <a href={contracts.termsAndConditions.permalink} target="_blank" rel="noreferrer">
            terms and conditions
          </a>
        </span>
      </label>
      <label className={styles.option}>
        <input
          type="checkbox"
          checked={accepted.personalData}
          onChange={(event) => onChange({ ...accepted, personalData: event.target.checked })}
        />
        <span>
          I authorize the{' '}
          <a
            href={contracts.personalDataAuthorization.permalink}
            target="_blank"
            rel="noreferrer"
          >
            processing of my personal data
          </a>
        </span>
      </label>
    </fieldset>
  )
}

export default AcceptanceFields
