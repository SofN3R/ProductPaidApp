import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import styles from './Modal.module.css'

interface ModalProps {
  title: string
  /** Keeps the dialog open while something must not be interrupted. */
  locked?: boolean
  onClose: () => void
  children: ReactNode
}

function Modal({ title, locked = false, onClose, children }: ModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    // A new title means a new step: the focus moves there so it gets announced.
    if (dialog.open) titleRef.current?.focus()
    else dialog.showModal()
  }, [title])

  const handleClose = () => {
    // Some browsers let a second Esc close the dialog even when the first was cancelled.
    if (locked) dialogRef.current?.showModal()
    else onClose()
  }

  // Every way of closing goes through the native close event, so the browser
  // gives the focus back to the button that opened the dialog.
  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (locked) event.preventDefault()
      }}
      onClose={handleClose}
    >
      <header className={styles.header}>
        <h2 ref={titleRef} id={titleId} className={styles.title} tabIndex={-1}>
          {title}
        </h2>
        <button
          type="button"
          className={styles.close}
          aria-label="Close"
          disabled={locked}
          onClick={() => dialogRef.current?.close()}
        >
          <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {children}
    </dialog>
  )
}

export default Modal
