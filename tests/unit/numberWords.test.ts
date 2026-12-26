import { describe, expect, it } from 'vitest'
import { writeMoney, writeNumber } from '../../shared/utils/numberWords'

describe('numbers in words', () => {
  it.each([
    [0, 'zero'], [1, 'um'], [14, 'quatorze'], [20, 'vinte'], [21, 'vinte e um'], [60, 'sessenta'], [100, 'cem'], [101, 'cento e um'],
    [999, 'novecentos e noventa e nove'], [1000, 'mil'], [1001, 'mil e um'], [1100, 'mil e cem'], [1250, 'mil duzentos e cinquenta'],
    [2000, 'dois mil'], [21_300, 'vinte e um mil e trezentos'], [100_000, 'cem mil'], [1_000_000, 'um milhão'],
    [2_500_000, 'dois milhões e quinhentos mil'], [1_234_567, 'um milhão duzentos e trinta e quatro mil quinhentos e sessenta e sete'],
  ])('writes %i', (number, text) => expect(writeNumber(number)).toBe(text))

  it('agrees with feminine nouns', () => {
    expect(writeNumber(1, 'feminine')).toBe('uma')
    expect(writeNumber(222, 'feminine')).toBe('duzentas e vinte e duas')
    expect(writeNumber(2001, 'feminine')).toBe('duas mil e uma')
    expect(writeNumber(2_000_000, 'feminine')).toBe('dois milhões')
    expect(writeNumber(11, 'feminine')).toBe('onze')
  })

  it.each([
    [95_000, 'novecentos e cinquenta reais'], [100, 'um real'], [1, 'um centavo'], [150, 'um real e cinquenta centavos'],
    [250_075, 'dois mil e quinhentos reais e setenta e cinco centavos'], [100_000_000, 'um milhão de reais'],
    [100_010_000, 'um milhão e cem reais'], [0, 'zero reais'],
  ])('writes %i cents', (cents, text) => expect(writeMoney(cents)).toBe(text))
})
