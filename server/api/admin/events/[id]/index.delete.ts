import { eq } from 'drizzle-orm'
import { events } from '../../../../database/schema'

export default defineAdminHandler(async (event) => {
  const { id, contractKey } = await findEvent(event, getValidId(event))
  // The file goes first: without the event, nobody would know that it exists if deleting it failed.
  if (contractKey) await useBindings(event).DOCUMENTS.delete(contractKey)
  await useDb(event).delete(events).where(eq(events.id, id))
  return sendNoContent(event)
})
