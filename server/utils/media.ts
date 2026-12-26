import type { H3Event } from 'h3'
import type { ImageKind } from '#shared/utils/images'
import { eq, inArray } from 'drizzle-orm'
import { beverages, drinks, eventTypes, galleryPhotos, images } from '../database/schema'

/** Key of one size of an uploaded image, inside the MEDIA bucket. */
export function getMediaKey(id: string, width: number) {
  return `images/${id}/${width}`
}

/** Makes sure that an image chosen in a form exists and was prepared for that use. */
export async function assertImage(event: H3Event, id: string | null, kind: ImageKind) {
  if (!id) return
  const row = await useDb(event).select().from(images).where(eq(images.id, id)).get()
  if (row?.kind !== kind) throw createError({ statusCode: 422, message: 'Imagem não encontrada. Envie de novo.' })
}

const ONE_DAY = 24 * 60 * 60 * 1000

/** Deletes images that nothing uses: the given ones right away, and those left by forms that were never saved after a day. */
export async function deleteUnusedImages(event: H3Event, ids: (string | null)[] = []) {
  const db = useDb(event)
  const [rows, { hero }, ...references] = await Promise.all([
    db.select().from(images),
    readSiteTexts(event),
    db.select({ id: beverages.imageId }).from(beverages),
    db.select({ id: drinks.imageId }).from(drinks),
    db.select({ id: galleryPhotos.imageId }).from(galleryPhotos),
    db.select({ id: eventTypes.imageId }).from(eventTypes),
  ])
  const used = new Set([hero.imageId, ...references.flat().map(row => row.id)])
  const unused = rows.filter(row => !used.has(row.id) && (ids.includes(row.id) || Date.now() - row.createdAt.getTime() > ONE_DAY)).slice(0, 90)
  if (!unused.length) return
  await db.delete(images).where(inArray(images.id, unused.map(row => row.id)))
  const keys = unused.flatMap(row => row.path ? [] : row.widths.map(width => getMediaKey(row.id, width)))
  if (keys.length) await useBindings(event).MEDIA.delete(keys)
}
