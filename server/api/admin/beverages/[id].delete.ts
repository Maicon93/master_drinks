import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { beverages } from '../../../database/schema'

const querySchema = z.object({ removeFromPlans: z.enum(['true', 'false']).optional() })

/** A beverage used by plans is only deleted when the request says that it knows about them. */
export default defineAdminHandler(async (event) => {
  const { id, imageId } = await findBeverage(event, getValidId(event))
  const { removeFromPlans } = getValidQuery(event, querySchema)
  const planNames = (await listBeverages(event)).find(beverage => beverage.id === id)?.planNames ?? []
  if (planNames.length && removeFromPlans !== 'true') {
    throw createError({ statusCode: 409, message: `Esta bebida está em: ${planNames.join(', ')}.` })
  }
  await commitContent(event, [useDb(event).delete(beverages).where(eq(beverages.id, id))])
  await deleteUnusedImages(event, [imageId])
  return sendNoContent(event)
})
