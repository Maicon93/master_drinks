import { describe, expect, it } from 'vitest'
import { addMonths, formatDuration, formatLongDate, formatShortDate, getMonthGrid, getToday, getWeekday, isValidDate, isValidTime } from '../../shared/utils/dates'

describe('dates', () => {
  it('runs these tests in a time zone far from Sao Paulo', () => {
    expect(new Date(0).getTimezoneOffset()).not.toBe(180)
  })

  it('knows the day in Sao Paulo around midnight', () => {
    expect(getToday(new Date('2027-01-01T02:59:59Z'))).toBe('2026-12-31')
    expect(getToday(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01')
  })

  it('formats without moving the day', () => {
    expect(formatShortDate('2027-03-01')).toBe('01/03/2027')
    expect(formatLongDate('2027-03-01')).toBe('1 de março de 2027')
    expect(getWeekday('2027-03-01')).toBe('segunda-feira')
  })

  it('refuses impossible dates and times', () => {
    expect(isValidDate('2028-02-29')).toBe(true)
    for (const value of ['2027-02-29', '2027-13-01', '27-01-01', '01/03/2027', '']) expect(isValidDate(value)).toBe(false)
    expect(isValidTime('23:59')).toBe(true)
    for (const value of ['24:00', '9:00', '12:60', '1']) expect(isValidTime(value)).toBe(false)
  })

  it('builds calendar months in whole weeks', () => {
    for (let month = 0; month < 36; month++) {
      const yearMonth = addMonths('2026-01', month)
      const days = getMonthGrid(yearMonth)
      expect(days.length % 7).toBe(0)
      expect(getWeekday(days[0]!)).toBe('domingo')
      expect(new Set(days).size).toBe(days.length)
      expect(days).toContain(`${yearMonth}-01`)
      expect(days).toContain(`${yearMonth}-28`)
    }
    expect(getMonthGrid('2027-02')).toHaveLength(35)
  })

  it('crosses years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
  })

  it('describes durations', () => {
    expect(formatDuration(60)).toBe('1 hora')
    expect(formatDuration(330)).toBe('5 horas e 30 minutos')
    expect(formatDuration(45)).toBe('45 minutos')
  })
})
