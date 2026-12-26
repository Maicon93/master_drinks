import { and, asc, gte, lte } from 'drizzle-orm'
import { z } from 'zod'
import { isValidDate } from '#shared/utils/dates'
import { events } from '../../../database/schema'

const querySchema = z.object({
  from: z.string().refine(isValidDate, 'Data inválida.').optional(),
  to: z.string().refine(isValidDate, 'Data inválida.').optional(),
})

export default defineAdminHandler(async (event) => {
  const { from, to } = getValidQuery(event, querySchema)
  return useDb(event).select(eventSummaryColumns).from(events)
    .where(and(from ? gte(events.date, from) : undefined, to ? lte(events.date, to) : undefined))
    .orderBy(asc(events.date), asc(events.time))
})
