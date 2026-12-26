const CPF_LENGTH = 11
const CNPJ_LENGTH = 14

/** Keeps digits and letters: since 2026 a CNPJ may have letters in its first twelve positions. */
export function normalizeDocument(value: string): string {
  return value.toUpperCase().replace(/[^0-9A-Z]/g, '')
}

function checkDigit(characters: string, weights: number[]): number {
  // The official rule uses the character code minus 48, which keeps digits as they are.
  const total = weights.reduce((sum, weight, index) => sum + (characters.charCodeAt(index) - 48) * weight, 0)
  const rest = total % 11
  return rest < 2 ? 0 : 11 - rest
}

function isRepeated(value: string) {
  return new Set(value).size === 1
}

export function isValidCpf(value: string): boolean {
  if (!/^\d{11}$/.test(value) || isRepeated(value)) return false
  const first = checkDigit(value, [10, 9, 8, 7, 6, 5, 4, 3, 2])
  const second = checkDigit(value, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
  return value.endsWith(`${first}${second}`)
}

export function isValidCnpj(value: string): boolean {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(value) || isRepeated(value)) return false
  const weights = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const first = checkDigit(value, weights)
  const second = checkDigit(value, [6, ...weights])
  return value.endsWith(`${first}${second}`)
}

/** Formats a complete or partial document. Without a type, it becomes a CNPJ after the eleventh character or with a letter. */
export function formatDocument(value: string, type?: 'cpf' | 'cnpj'): string {
  const characters = normalizeDocument(value).slice(0, CNPJ_LENGTH)
  const isCpf = type ? type === 'cpf' : characters.length <= CPF_LENGTH && /^\d*$/.test(characters)
  const separators: Record<number, string> = isCpf ? { 3: '.', 6: '.', 9: '-' } : { 2: '.', 5: '.', 8: '/', 12: '-' }
  return [...characters].map((character, index) => (separators[index] ?? '') + character).join('')
}
