type Gender = 'masculine' | 'feminine'

const units = [
  '', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
  'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove',
]
const tens = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
const hundreds = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']
const scales = [
  { value: 1_000_000_000, singular: 'bilhão', plural: 'bilhões' },
  { value: 1_000_000, singular: 'milhão', plural: 'milhões' },
]

function writeBelowThousand(number: number, gender: Gender): string {
  if (number === 100) return 'cem'
  const isFeminine = gender === 'feminine'
  const hundred = hundreds[Math.floor(number / 100)]!
  const rest = number % 100
  const unit = units[rest < 20 ? rest : rest % 10]!
  return [
    isFeminine ? hundred.replace(/os$/, 'as') : hundred,
    rest >= 20 ? tens[Math.floor(rest / 10)]! : '',
    isFeminine ? unit.replace(/^um$/, 'uma').replace(/^dois$/, 'duas') : unit,
  ].filter(Boolean).join(' e ')
}

/** Writes a whole number in Portuguese: `1250` becomes `mil duzentos e cinquenta`. */
export function writeNumber(number: number, gender: Gender = 'masculine'): string {
  if (number === 0) return 'zero'
  const groups: { value: number, text: string }[] = []
  let rest = number
  for (const { value, singular, plural } of scales) {
    const amount = Math.floor(rest / value)
    // Million and billion are masculine nouns, whatever is being counted.
    if (amount) groups.push({ value: amount, text: `${writeBelowThousand(amount, 'masculine')} ${amount === 1 ? singular : plural}` })
    rest %= value
  }
  const thousands = Math.floor(rest / 1000)
  if (thousands) groups.push({ value: thousands, text: thousands === 1 ? 'mil' : `${writeBelowThousand(thousands, gender)} mil` })
  rest %= 1000
  if (rest) groups.push({ value: rest, text: writeBelowThousand(rest, gender) })

  return groups.reduce((text, group, index) => {
    if (!index) return group.text
    // "mil e cem" and "mil e vinte", but "mil cento e vinte".
    const isLast = index === groups.length - 1
    const isSimple = group.value < 100 || group.value % 100 === 0
    return `${text}${isLast && isSimple ? ' e ' : ' '}${group.text}`
  }, '')
}

/** `95050` cents become `novecentos e cinquenta reais e cinquenta centavos`. */
export function writeMoney(cents: number): string {
  const reais = Math.floor(cents / 100)
  const rest = cents % 100
  const parts = []
  // "um milhão de reais", but "um milhão e cem reais".
  if (reais || !rest) parts.push(`${writeNumber(reais)}${reais && reais % 1_000_000 === 0 ? ' de' : ''} ${reais === 1 ? 'real' : 'reais'}`)
  if (rest) parts.push(`${writeNumber(rest)} ${rest === 1 ? 'centavo' : 'centavos'}`)
  return parts.join(' e ')
}
