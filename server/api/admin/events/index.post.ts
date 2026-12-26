import { eventSchema } from '#shared/schemas/event'

export default defineAdminHandler(async (event) => {
  const data = await readValidBody(event, eventSchema)
  const id = crypto.randomUUID()
  await saveEvent(event, id, data, true)
  setResponseStatus(event, 201)
  return readEventDetails(event, id)
})
