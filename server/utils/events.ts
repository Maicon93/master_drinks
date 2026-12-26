import type { H3Event } from 'h3'
import type { EventData } from '#shared/schemas/event'
import type { EventDetails } from '#shared/types/admin'
import { asc, eq } from 'drizzle-orm'
import { eventCosts, events } from '../database/schema'

export const eventSummaryColumns = {
  id: events.id,
  title: events.title,
  date: events.date,
  time: events.time,
  venue: events.venue,
  city: events.city,
  grossAmountCents: events.grossAmountCents,
}

export async function findEvent(event: H3Event, id: string) {
  const row = await useDb(event).select().from(events).where(eq(events.id, id)).get()
  if (!row) throw createNotFoundError('Evento não encontrado.')
  return row
}

export async function readEventDetails(event: H3Event, id: string): Promise<EventDetails> {
  const [row, costs] = await Promise.all([
    findEvent(event, id),
    useDb(event)
      .select({ title: eventCosts.title, amountCents: eventCosts.amountCents })
      .from(eventCosts).where(eq(eventCosts.eventId, id)).orderBy(asc(eventCosts.position)),
  ])
  const { contractKey, contractFileName, contractSize, isSample, createdAt, updatedAt, ...details } = row
  return {
    ...details,
    costs,
    contract: contractFileName ? { fileName: contractFileName, size: contractSize ?? 0 } : null,
  }
}

/** Saves the event and its costs together: either everything is stored or nothing is. */
export async function saveEvent(event: H3Event, id: string, { costs, ...data }: EventData, isNew: boolean) {
  if (data.clientId) await findClient(event, data.clientId)
  const db = useDb(event)
  const rows = costs.map((cost, position) => ({ ...cost, id: crypto.randomUUID(), eventId: id, position }))
  // D1 accepts at most 100 parameters in a query, and each cost uses five.
  const chunks = Array.from({ length: Math.ceil(rows.length / 20) }, (_, index) => rows.slice(index * 20, (index + 1) * 20))

  await db.batch([
    isNew
      ? db.insert(events).values({ ...data, id })
      // A sample that the user edits becomes theirs, so clearing the samples does not delete it.
      : db.update(events).set({ ...data, isSample: false }).where(eq(events.id, id)),
    db.delete(eventCosts).where(eq(eventCosts.eventId, id)),
    ...chunks.map(chunk => db.insert(eventCosts).values(chunk)),
  ])
}
