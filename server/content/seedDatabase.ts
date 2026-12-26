import type { BatchItem } from 'drizzle-orm/batch'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import { eq } from 'drizzle-orm'
import * as schema from '../database/schema.ts'
import { defaultContent } from './defaultContent.ts'

/** Set once the content is in the database. From then on only the admin changes it. */
export const SEEDED_KEY = 'site.seeded'

export function getSectionKey(section: string) {
  return `site.text.${section}`
}

/**
 * Fills a new database with the default content, all at once or not at all.
 * Returns `false` without touching anything when that was already done, so nothing edited or deleted comes back.
 */
export async function seedDatabase(db: DrizzleD1Database<typeof schema>): Promise<boolean> {
  if (await db.select().from(schema.settings).where(eq(schema.settings.key, SEEDED_KEY)).get()) return false
  const { texts, ...rows } = defaultContent
  const statements: BatchItem<'sqlite'>[] = [
    // First, so two seeds running together cannot both go through: the second one fails here.
    db.insert(schema.settings).values({ key: SEEDED_KEY, value: true }),
    ...Object.entries(texts).map(([section, value]) => db.insert(schema.settings).values({ key: getSectionKey(section), value })),
    // One row at a time: D1 accepts at most 100 parameters in a query.
    ...rows.images.map(row => db.insert(schema.images).values(row)),
    ...rows.beverages.map(row => db.insert(schema.beverages).values(row)),
    ...rows.plans.map(row => db.insert(schema.plans).values(row)),
    ...rows.planBeverages.map(row => db.insert(schema.planBeverages).values(row)),
    ...rows.drinks.map(row => db.insert(schema.drinks).values(row)),
    ...rows.galleryPhotos.map(row => db.insert(schema.galleryPhotos).values(row)),
    ...rows.eventTypes.map(row => db.insert(schema.eventTypes).values(row)),
  ]
  await db.batch(statements as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
  return true
}
