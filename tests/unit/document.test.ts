import { describe, expect, it } from 'vitest'
import { formatDocument, isValidCnpj, isValidCpf, normalizeDocument } from '../../shared/utils/document'

describe('documents', () => {
  it('validates CPF check digits', () => {
    expect(isValidCpf('52998224725')).toBe(true)
    expect(isValidCpf('52998224724')).toBe(false)
    expect(isValidCpf('11111111111')).toBe(false)
    expect(isValidCpf('5299822472')).toBe(false)
  })

  it('validates numeric and alphanumeric CNPJ', () => {
    expect(isValidCnpj('11222333000181')).toBe(true)
    expect(isValidCnpj('11222333000180')).toBe(false)
    // Example published by Receita Federal for the format with letters.
    expect(isValidCnpj('12ABC34501DE35')).toBe(true)
    expect(isValidCnpj('12ABC34501DE36')).toBe(false)
    expect(isValidCnpj('00000000000000')).toBe(false)
  })

  it('formats while typing', () => {
    expect(formatDocument('529')).toBe('529')
    expect(formatDocument('5299')).toBe('529.9')
    expect(formatDocument('52998224725')).toBe('529.982.247-25')
    expect(formatDocument('11222333000181')).toBe('11.222.333/0001-81')
    expect(formatDocument('12abc34501de35')).toBe('12.ABC.345/01DE-35')
    expect(formatDocument('112223330', 'cnpj')).toBe('11.222.333/0')
    expect(normalizeDocument('529.982.247-25')).toBe('52998224725')
  })
})
