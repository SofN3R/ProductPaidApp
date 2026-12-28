const copFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export function formatCop(amount: number): string {
  return copFormatter.format(amount)
}
