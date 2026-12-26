import { eq } from 'drizzle-orm'
import { beverageSchema } from '#shared/schemas/content'
import { DEFAULT_SCALES } from '#shared/utils/bottles'
import { beverages } from '../../../database/schema'

export default defineAdminHandler(async (event) => {
  const { id, imageId: previousImageId } = await findBeverage(event, getValidId(event))
  const data = await readValidBody(event, beverageSchema)
  await assertImage(event, data.imageId, 'bottle')
  // The scales were adjusted for the previous photo.
  const scales = data.imageId === previousImageId ? {} : DEFAULT_SCALES
  await commitContent(event, [useDb(event).update(beverages).set({ ...data, ...scales }).where(eq(beverages.id, id))])
  await deleteUnusedImages(event, [previousImageId])
  return { id }
})
