/** One billion reais: far above any event and still an exact integer. */
export const MAX_AMOUNT_CENTS = 100_000_000_000

const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatMoney(cents: number): string {
  // Intl separates the symbol with a non-breaking space, which is awkward to search for and to copy.
  return formatter.format(cents / 100).replace(/\u00A0/g, ' ')
}

/** Reads what was typed as cents, like bank apps do: `1`, `12`, `123` become 0,01, 0,12 and 1,23. */
export function parseTypedMoney(typed: string): number | null {
  const digits = typed.replace(/\D/g, '')
  if (!digits) return null
  return Math.min(Number(digits), MAX_AMOUNT_CENTS)
}

export function sumCents(amounts: (number | null)[]): number {
  return amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0)
}
