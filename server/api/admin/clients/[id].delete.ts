import { count, eq } from 'drizzle-orm'
import { z } from 'zod'
import { clients, events } from '../../../database/schema'

const querySchema = z.object({ keepEvents: z.enum(['true', 'false']).optional() })

/** A client with events is only deleted when the request says that it knows about them. The events stay, without a client. */
export default defineAdminHandler(async (event) => {
  const { id } = await findClient(event, getValidId(event))
  const { keepEvents } = getValidQuery(event, querySchema)
  const db = useDb(event)
  const total = (await db.select({ total: count() }).from(events).where(eq(events.clientId, id)).get())?.total ?? 0
  if (total && keepEvents !== 'true') {
    throw createError({ statusCode: 409, message: total === 1 ? 'Este cliente tem 1 evento.' : `Este cliente tem ${total} eventos.` })
  }
  await db.batch([
    db.update(events).set({ clientId: null }).where(eq(events.clientId, id)),
    db.delete(clients).where(eq(clients.id, id)),
  ])
  return sendNoContent(event)
})
