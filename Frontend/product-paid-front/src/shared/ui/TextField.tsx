import { useId } from 'react'
import type { ChangeEvent, ComponentProps, ReactNode } from 'react'
import { caretAfterFormat } from './caretAfterFormat.ts'
import styles from './Field.module.css'

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'onChange' | 'value'> {
  label: string
  value: string
  error?: string
  adornment?: ReactNode
  format?: (raw: string) => string
  onChange: (value: string) => void
}

function TextField({
  label,
  value,
  error,
  adornment,
  format,
  onChange,
  required = true,
  ...inputProps
}: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    if (format) {
      const formatted = format(input.value)
      const caret = caretAfterFormat(
        input.value,
        input.selectionStart ?? input.value.length,
        formatted,
      )
      input.value = formatted
      input.setSelectionRange(caret, caret)
    }
    onChange(input.value)
  }

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {!required && <span className={styles.optional}> (optional)</span>}
      </label>
      <div className={styles.control}>
        <input
          type="text"
          {...inputProps}
          id={id}
          className={styles.input}
          value={value}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={handleChange}
        />
        {adornment && <span className={styles.adornment}>{adornment}</span>}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

export default TextField
