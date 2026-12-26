import { clientSchema } from '#shared/schemas/client'
import { clients } from '../../../database/schema'

export default defineAdminHandler(async (event) => {
  const data = await readValidBody(event, clientSchema)
  const id = crypto.randomUUID()
  await useDb(event).insert(clients).values({ ...data, id })
  setResponseStatus(event, 201)
  return { id }
})
