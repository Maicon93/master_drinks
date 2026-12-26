import { eq } from 'drizzle-orm'
import { clientSchema } from '#shared/schemas/client'
import { clients } from '../../../database/schema'

export default defineAdminHandler(async (event) => {
  const { id } = await findClient(event, getValidId(event))
  const data = await readValidBody(event, clientSchema)
  await useDb(event).update(clients).set({ ...data, isSample: false }).where(eq(clients.id, id))
  return { id }
})
