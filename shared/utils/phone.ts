/** `5549989202247` becomes `(49) 98920-2247`. */
export function formatPhone(number: string): string {
  const local = number.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  if (local.length <= 2) return local
  const start = local.length > 10 ? 7 : 6
  const rest = local.length > start ? `${local.slice(2, start)}-${local.slice(start)}` : local.slice(2)
  return `(${local.slice(0, 2)}) ${rest}`
}

/** Digits with the country code, as wa.me expects. */
export function normalizePhone(typed: string): string {
  const digits = typed.replace(/\D/g, '')
  return digits.length >= 12 && digits.startsWith('55') ? digits : `55${digits}`
}
