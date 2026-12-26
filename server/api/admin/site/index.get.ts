import type { AdminSite } from '#shared/types/admin'
import { count, eq } from 'drizzle-orm'
import { drinks, images } from '../../../database/schema'

export default defineAdminHandler(async (event): Promise<AdminSite> => {
  const db = useDb(event)
  const { isSeeded, ...texts } = await readSiteTexts(event)
  const [heroImage, visibleDrinks] = await Promise.all([
    db.select().from(images).where(eq(images.id, texts.hero.imageId)).get(),
    db.select({ total: count() }).from(drinks).where(eq(drinks.isHidden, false)).get(),
  ])
  return { texts, heroImage: heroImage ? toSiteImage(heroImage) : null, drinkCount: visibleDrinks?.total ?? 0 }
})
