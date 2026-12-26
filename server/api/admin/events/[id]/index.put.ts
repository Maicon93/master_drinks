import { eventSchema } from '#shared/schemas/event'

export default defineAdminHandler(async (event) => {
  const id = getValidId(event)
  const data = await readValidBody(event, eventSchema)
  await findEvent(event, id)
  await saveEvent(event, id, data, false)
  return readEventDetails(event, id)
})
