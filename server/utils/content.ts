import type { BatchItem } from 'drizzle-orm/batch'
import type { H3Event } from 'h3'
import type { z } from 'zod'
import type { drinks, eventTypes, galleryPhotos } from '../database/schema'
import { eq, max } from 'drizzle-orm'
import { orderSchema } from '#shared/schemas/content'

/** Tables whose items the user puts in order. */
type OrderedTable = typeof drinks | typeof galleryPhotos | typeof eventTypes

/** Stores a change of the site all at once and publishes it, by giving the content a new version. */
export async function commitContent(event: H3Event, statements: BatchItem<'sqlite'>[]) {
  await useDb(event).batch([createVersionUpdate(event), ...statements])
}

/** Position for a new item, after all the others. */
async function getNextPosition(event: H3Event, table: OrderedTable): Promise<number> {
  const row = await useDb(event).select({ last: max(table.position) }).from(table).get()
  return (row?.last ?? -1) + 1
}

export async function saveOrder(event: H3Event, table: OrderedTable) {
  const { ids } = await readValidBody(event, orderSchema)
  const db = useDb(event)
  const stored = new Set((await db.select({ id: table.id }).from(table)).map(row => row.id))
  if (stored.size !== ids.length || new Set(ids).size !== ids.length || ids.some(id => !stored.has(id))) {
    throw createError({ statusCode: 409, message: 'A lista mudou enquanto você organizava. Confira e tente de novo.' })
  }
  await commitContent(event, ids.map((id, position) => db.update(table).set({ position }).where(eq(table.id, id))))
  return sendNoContent(event)
}

type StoredItem = { id: string, imageId: string | null }
type FindItem = (event: H3Event, id: string) => Promise<StoredItem>
/** Its output has the columns of the table, which TypeScript cannot follow through the union of tables. */
type ItemSchema = z.ZodType<{ imageId: string | null }>

export async function createListItem(event: H3Event, table: OrderedTable, schema: ItemSchema) {
  const data = await readValidBody(event, schema)
  const [position] = await Promise.all([getNextPosition(event, table), assertImage(event, data.imageId, 'photo')])
  const id = crypto.randomUUID()
  await commitContent(event, [useDb(event).insert(table).values({ ...data, id, position } as unknown as OrderedTable['$inferInsert'])])
  setResponseStatus(event, 201)
  return { id }
}

export async function updateListItem(event: H3Event, table: OrderedTable, schema: ItemSchema, find: FindItem) {
  const { id, imageId: previousImageId } = await find(event, getValidId(event))
  const data = await readValidBody(event, schema)
  await assertImage(event, data.imageId, 'photo')
  await commitContent(event, [useDb(event).update(table).set(data).where(eq(table.id, id))])
  await deleteUnusedImages(event, [previousImageId])
  return { id }
}

export async function deleteListItem(event: H3Event, table: OrderedTable, find: FindItem) {
  const { id, imageId } = await find(event, getValidId(event))
  await commitContent(event, [useDb(event).delete(table).where(eq(table.id, id))])
  await deleteUnusedImages(event, [imageId])
  return sendNoContent(event)
}
