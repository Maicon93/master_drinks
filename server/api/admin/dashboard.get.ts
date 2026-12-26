import type { Dashboard } from '#shared/types/admin'
import { and, asc, count, eq, gte, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getToday } from '#shared/utils/dates'
import { eventCosts, events } from '../../database/schema'

const querySchema = z.object({ year: z.coerce.number().int().min(1900).max(2199).optional() })

export default defineAdminHandler(async (event): Promise<Dashboard> => {
  const db = useDb(event)
  const today = getToday()
  const currentYear = Number(today.slice(0, 4))
  const year = getValidQuery(event, querySchema).year ?? currentYear

  const yearOf = sql<string>`substr(${events.date}, 1, 4)`
  const yearMonth = sql<string>`substr(${events.date}, 1, 7)`
  const inYear = eq(yearOf, String(year))

  const [yearRows, grossRows, costRows, withoutAmount, thisMonth, upcoming] = await Promise.all([
    db.selectDistinct({ year: yearOf }).from(events),
    db.select({ yearMonth, eventCount: count(), grossCents: sql<number>`coalesce(sum(${events.grossAmountCents}), 0)` })
      .from(events).where(inYear).groupBy(yearMonth),
    // Apart from the query above, otherwise an event would count once for each of its costs.
    db.select({ yearMonth, costsCents: sql<number>`sum(${eventCosts.amountCents})` })
      .from(eventCosts).innerJoin(events, eq(eventCosts.eventId, events.id)).where(inYear).groupBy(yearMonth),
    db.select({ total: count() }).from(events).where(and(inYear, isNull(events.grossAmountCents))).get(),
    db.select({ total: count() }).from(events).where(eq(yearMonth, today.slice(0, 7))).get(),
    db.select(eventSummaryColumns).from(events).where(gte(events.date, today)).orderBy(asc(events.date), asc(events.time)).limit(5),
  ])

  return {
    year,
    years: [...new Set([...yearRows.map(row => Number(row.year)), currentYear, year])].sort((a, b) => b - a),
    months: buildMonthSummaries(year, grossRows.map(row => ({
      ...row,
      costsCents: costRows.find(cost => cost.yearMonth === row.yearMonth)?.costsCents ?? 0,
    }))),
    eventsWithoutAmount: withoutAmount?.total ?? 0,
    currentMonthEventCount: thisMonth?.total ?? 0,
    upcoming,
  }
})
