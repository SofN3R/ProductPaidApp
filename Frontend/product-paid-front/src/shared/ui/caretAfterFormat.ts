/** Keeps the caret next to the same digit after separators are added or removed. */
export function caretAfterFormat(raw: string, caret: number, formatted: string): number {
  if (caret >= raw.length) return formatted.length

  let digitsLeft = raw.slice(0, caret).replace(/\D/g, '').length
  let position = 0
  while (digitsLeft > 0 && position < formatted.length) {
    if (/\d/.test(formatted[position])) digitsLeft -= 1
    position += 1
  }
  return position
}
