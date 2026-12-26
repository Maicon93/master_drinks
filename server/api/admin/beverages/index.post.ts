import { beverageSchema } from '#shared/schemas/content'
import { DEFAULT_SCALES } from '#shared/utils/bottles'
import { beverages } from '../../../database/schema'

export default defineAdminHandler(async (event) => {
  const data = await readValidBody(event, beverageSchema)
  await assertImage(event, data.imageId, 'bottle')
  const id = crypto.randomUUID()
  await commitContent(event, [useDb(event).insert(beverages).values({ ...data, ...DEFAULT_SCALES, id })])
  setResponseStatus(event, 201)
  return { id }
})
