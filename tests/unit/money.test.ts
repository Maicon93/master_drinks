import { describe, expect, it } from 'vitest'
import { buildMonthSummaries } from '../../server/utils/dashboard'
import { formatMoney, MAX_AMOUNT_CENTS, parseTypedMoney, sumCents } from '../../shared/utils/money'

describe('money', () => {
  it('formats cents as reais', () => {
    expect(formatMoney(0)).toBe('R$ 0,00')
    expect(formatMoney(123456789)).toBe('R$ 1.234.567,89')
    expect(formatMoney(-5050)).toBe('-R$ 50,50')
  })

  it('reads typed digits as cents', () => {
    expect(parseTypedMoney('')).toBeNull()
    expect(parseTypedMoney('R$ ')).toBeNull()
    expect(parseTypedMoney('5')).toBe(5)
    expect(parseTypedMoney('R$ 1.234,56')).toBe(123456)
    expect(parseTypedMoney('9'.repeat(30))).toBe(MAX_AMOUNT_CENTS)
  })

  it('goes back and forth without losing cents', () => {
    for (const cents of [1, 10, 29, 57, 1999, 450000, 123456789]) expect(parseTypedMoney(formatMoney(cents))).toBe(cents)
  })

  it('adds exactly, ignoring empty amounts', () => {
    expect(sumCents([10, 20, null, 70])).toBe(100)
    expect(sumCents([])).toBe(0)
  })
})

describe('buildMonthSummaries', () => {
  it('fills the whole year and may report a loss', () => {
    const months = buildMonthSummaries(2027, [
      { yearMonth: '2027-03', eventCount: 2, grossCents: 1000, costsCents: 1500 },
      { yearMonth: '2026-03', eventCount: 9, grossCents: 9999, costsCents: 0 },
    ])
    expect(months).toHaveLength(12)
    expect(months[2]).toEqual({ month: 3, eventCount: 2, grossCents: 1000, costsCents: 1500, profitCents: -500 })
    expect(months[0]).toEqual({ month: 1, eventCount: 0, grossCents: 0, costsCents: 0, profitCents: 0 })
  })
})
