import type { MonthSummary } from '#shared/types/admin'

interface MonthlyTotals {
  /** `YYYY-MM` */
  yearMonth: string
  eventCount: number
  grossCents: number
  costsCents: number
}

/** Fills the twelve months of the year, including the empty ones. */
export function buildMonthSummaries(year: number, totals: MonthlyTotals[]): MonthSummary[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    const total = totals.find(item => item.yearMonth === `${year}-${String(month).padStart(2, '0')}`)
    const grossCents = total?.grossCents ?? 0
    const costsCents = total?.costsCents ?? 0
    return { month, eventCount: total?.eventCount ?? 0, grossCents, costsCents, profitCents: grossCents - costsCents }
  })
}
