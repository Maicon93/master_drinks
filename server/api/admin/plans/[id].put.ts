import { and, eq, inArray, ne } from 'drizzle-orm'
import { planSchema } from '#shared/schemas/content'
import { beverages, planBeverages, plans } from '../../../database/schema'

export default defineAdminHandler(async (event) => {
  const { id } = await findPlan(event, getValidId(event))
  const { beverageIds, ...data } = await readValidBody(event, planSchema)
  const db = useDb(event)

  const usedIds = [...new Set([...beverageIds, ...data.courtesyBeverageId ? [data.courtesyBeverageId] : []])]
  const found = usedIds.length ? await db.select({ id: beverages.id }).from(beverages).where(inArray(beverages.id, usedIds)) : []
  if (found.length !== usedIds.length) {
    throw createError({ statusCode: 422, message: 'Uma das bebidas escolhidas não existe mais. Abra o pacote de novo.' })
  }

  await commitContent(event, [
    // Only one plan stands out at a time.
    ...data.isFeatured ? [db.update(plans).set({ isFeatured: false }).where(and(ne(plans.id, id), eq(plans.isFeatured, true)))] : [],
    db.update(plans).set(data).where(eq(plans.id, id)),
    db.delete(planBeverages).where(eq(planBeverages.planId, id)),
    ...beverageIds.length ? [db.insert(planBeverages).values(beverageIds.map((beverageId, position) => ({ planId: id, beverageId, position })))] : [],
  ])
  return { id }
})
