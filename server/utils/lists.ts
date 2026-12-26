import type { H3Event } from 'h3'
import type { AdminDrink, AdminEventType, AdminGalleryPhoto } from '#shared/types/admin'
import { asc, eq } from 'drizzle-orm'
import { drinks, eventTypes, galleryPhotos, images } from '../database/schema'

/* Lists of the site that the user puts in order. */

export async function listDrinks(event: H3Event): Promise<AdminDrink[]> {
  const rows = await useDb(event).select().from(drinks)
    .leftJoin(images, eq(drinks.imageId, images.id)).orderBy(asc(drinks.position))
  return rows.map(({ drinks: { position, createdAt, updatedAt, ...item }, images: image }) => ({ ...item, image: image && toSiteImage(image) }))
}

export async function findDrink(event: H3Event, id: string) {
  const row = await useDb(event).select().from(drinks).where(eq(drinks.id, id)).get()
  if (!row) throw createNotFoundError('Drink não encontrado.')
  return row
}

export async function listGalleryPhotos(event: H3Event): Promise<AdminGalleryPhoto[]> {
  const rows = await useDb(event).select().from(galleryPhotos)
    .innerJoin(images, eq(galleryPhotos.imageId, images.id)).orderBy(asc(galleryPhotos.position))
  return rows.map(({ gallery_photos: { position, createdAt, updatedAt, ...item }, images: image }) => ({ ...item, image: toSiteImage(image) }))
}

export async function findGalleryPhoto(event: H3Event, id: string) {
  const row = await useDb(event).select().from(galleryPhotos).where(eq(galleryPhotos.id, id)).get()
  if (!row) throw createNotFoundError('Foto não encontrada.')
  return row
}

export async function listEventTypes(event: H3Event): Promise<AdminEventType[]> {
  const rows = await useDb(event).select().from(eventTypes)
    .innerJoin(images, eq(eventTypes.imageId, images.id)).orderBy(asc(eventTypes.position))
  return rows.map(({ event_types: { position, createdAt, updatedAt, ...item }, images: image }) => ({ ...item, image: toSiteImage(image) }))
}

export async function findEventType(event: H3Event, id: string) {
  const row = await useDb(event).select().from(eventTypes).where(eq(eventTypes.id, id)).get()
  if (!row) throw createNotFoundError('Tipo de evento não encontrado.')
  return row
}
