import type { H3Event } from 'h3'
import type { AdminBeverage } from '#shared/types/admin'
import { asc, eq } from 'drizzle-orm'
import { beverages, images, planBeverages, plans } from '../database/schema'

export async function listBeverages(event: H3Event): Promise<AdminBeverage[]> {
  const db = useDb(event)
  const [rows, planRows, uses] = await Promise.all([
    db.select().from(beverages).innerJoin(images, eq(beverages.imageId, images.id)),
    db.select().from(plans).orderBy(asc(plans.position)),
    db.select().from(planBeverages),
  ])
  return rows
    .map(({ beverages: beverage, images: image }) => ({
      id: beverage.id,
      name: beverage.name,
      alt: beverage.alt,
      imageId: beverage.imageId,
      height: beverage.height,
      isOpaque: image.isOpaque,
      bottle: toBottle(beverage, toSiteImage(image)),
      planNames: planRows
        .filter(plan => plan.courtesyBeverageId === beverage.id || uses.some(use => use.planId === plan.id && use.beverageId === beverage.id))
        .map(plan => plan.name),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export async function findBeverage(event: H3Event, id: string) {
  const row = await useDb(event).select().from(beverages).where(eq(beverages.id, id)).get()
  if (!row) throw createNotFoundError('Bebida não encontrada.')
  return row
}
