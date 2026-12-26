import type { H3Event } from 'h3'
import type { AdminClient } from '#shared/types/admin'
import { desc, eq, isNotNull } from 'drizzle-orm'
import { clients, events } from '../database/schema'

function toClient({ isSample, createdAt, updatedAt, ...client }: typeof clients.$inferSelect) {
  return client
}

export async function listClients(event: H3Event): Promise<AdminClient[]> {
  const db = useDb(event)
  const [rows, eventRows] = await Promise.all([
    db.select().from(clients),
    db.select({ id: events.id, title: events.title, date: events.date, clientId: events.clientId })
      .from(events).where(isNotNull(events.clientId)).orderBy(desc(events.date)),
  ])
  const eventsByClient = Map.groupBy(eventRows, row => row.clientId)
  return rows
    .map(row => ({
      ...toClient(row),
      events: (eventsByClient.get(row.id) ?? []).map(({ id, title, date }) => ({ id, title, date })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export async function findClient(event: H3Event, id: string) {
  const row = await useDb(event).select().from(clients).where(eq(clients.id, id)).get()
  if (!row) throw createNotFoundError('Cliente não encontrado.')
  return toClient(row)
}
