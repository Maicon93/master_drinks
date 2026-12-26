/** Formats cents as reais, without decimals when there are none: `R$ 2.000`. */
export function formatPrice(cents: number): string {
  const digits = cents % 100 ? 2 : 0
  return (cents / 100)
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace(/\s/g, ' ')
}
