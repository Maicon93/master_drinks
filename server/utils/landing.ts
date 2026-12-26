import type { H3Event } from 'h3'
import type { ContentRows } from '../content/defaultContent'
import type { Bottle, LandingContent, Photo, SiteImage } from '#shared/types/content'
import { eq, like } from 'drizzle-orm'
import { HEIGHT_FACTORS } from '#shared/utils/bottles'
import { formatFocus } from '#shared/utils/images'
import { formatPhone } from '#shared/utils/phone'
import { fillDrinkCount } from '#shared/utils/texts'
import { defaultContent } from '../content/defaultContent'
import { getSectionKey, SEEDED_KEY } from '../content/seedDatabase'
import * as schema from '../database/schema'

export function toSiteImage({ id, path, width, height, widths }: SiteImage): SiteImage {
  return { id, path, width, height, widths }
}

export function toBottle({ id, name, alt, height, frontScale, backScale }: ContentRows['beverages'][number], image: SiteImage): Bottle {
  const factor = HEIGHT_FACTORS[height]
  return { id, name, alt: alt ?? name, image, frontScale: frontScale * factor, backScale: backScale * factor }
}

function byPosition(a: { position: number }, b: { position: number }) {
  return a.position - b.position
}

/** Turns the stored content into what the public page shows. Hidden items stay out. */
export function buildLanding(rows: ContentRows): LandingContent {
  const { texts } = rows
  const images = new Map(rows.images.map(row => [row.id, toSiteImage(row)]))

  function getPhoto(row: { imageId: string | null, alt: string, focusX: number, focusY: number }): Photo | null {
    const image = row.imageId ? images.get(row.imageId) : undefined
    return image ? { image, alt: row.alt, focus: formatFocus(row) } : null
  }

  const bottles = new Map(rows.beverages.flatMap((beverage): [string, Bottle][] => {
    const image = images.get(beverage.imageId)
    return image ? [[beverage.id, toBottle(beverage, image)]] : []
  }))

  const drinks = rows.drinks.filter(drink => !drink.isHidden).toSorted(byPosition).map(drink => ({
    id: drink.id,
    name: drink.name,
    style: drink.style,
    ingredients: drink.ingredients,
    glass: drink.glass,
    photo: getPhoto({ ...drink, alt: `Foto do drink ${drink.name}` }),
    isNameOnPhoto: drink.isNameOnPhoto,
  }))
  const fill = (text: string) => fillDrinkCount(text, drinks.length)

  const plans = rows.plans
    // Without drinks on the menu there is nothing to pick from.
    .filter(plan => !plan.isHidden && (!plan.isCustom || drinks.length))
    .toSorted(byPosition)
    .map(plan => ({
      id: plan.id,
      name: plan.name,
      price: plan.priceCents,
      maxGuests: plan.maxGuests,
      maxHours: plan.maxHours,
      bottles: plan.isCustom
        ? []
        : rows.planBeverages.filter(item => item.planId === plan.id).toSorted(byPosition).flatMap(item => bottles.get(item.beverageId) ?? []),
      items: plan.items,
      description: plan.description && fill(plan.description),
      courtesy: plan.courtesy
        ? { text: plan.courtesy, bottle: (plan.courtesyBeverageId && bottles.get(plan.courtesyBeverageId)) || null }
        : null,
      isFeatured: plan.isFeatured,
      isCustom: plan.isCustom,
    }))

  const { hero, contact } = texts
  const defaultHero = defaultContent.texts.hero
  const defaultHeroImage = toSiteImage(defaultContent.images.find(image => image.id === defaultHero.imageId)!)

  return {
    seo: { title: texts.seo.title, description: fill(texts.seo.description) },
    hero: {
      title: hero.title,
      text: fill(hero.text),
      buttonLabel: hero.buttonLabel,
      photo: getPhoto({ ...hero, alt: hero.imageAlt })
        ?? { image: defaultHeroImage, alt: defaultHero.imageAlt, focus: formatFocus(defaultHero) },
    },
    drinks: { title: texts.drinks.title, text: fill(texts.drinks.text), items: drinks },
    gallery: {
      title: texts.gallery.title,
      photos: rows.galleryPhotos.toSorted(byPosition).flatMap((row) => {
        const photo = getPhoto(row)
        return photo ? [{ ...photo, id: row.id, caption: row.caption }] : []
      }),
    },
    eventTypes: {
      title: texts.eventTypes.title,
      items: rows.eventTypes.toSorted(byPosition).flatMap((row) => {
        const photo = getPhoto(row)
        return photo ? [{ id: row.id, name: row.name, inMessage: row.inMessage, photo }] : []
      }),
    },
    quote: { title: texts.quote.title, plans },
    contact: {
      whatsappNumber: contact.whatsappNumber,
      whatsappLabel: formatPhone(contact.whatsappNumber),
      instagramLabel: `@${contact.instagramHandle}`,
      instagramUrl: `https://www.instagram.com/${contact.instagramHandle}/`,
    },
  }
}

export async function readSiteTexts(event: H3Event): Promise<ContentRows['texts'] & { isSeeded: boolean }> {
  const rows = await useDb(event).select().from(schema.settings).where(like(schema.settings.key, 'site.%'))
  const values = new Map(rows.map(row => [row.key, row.value]))
  const texts = Object.fromEntries(Object.entries(defaultContent.texts).map(([section, value]) =>
    [section, values.get(getSectionKey(section)) ?? value])) as ContentRows['texts']
  return { ...texts, isSeeded: values.has(SEEDED_KEY) }
}

async function readLanding(event: H3Event): Promise<LandingContent> {
  const db = useDb(event)
  const [{ isSeeded, ...texts }, images, beverages, plans, planBeverages, drinks, galleryPhotos, eventTypes] = await Promise.all([
    readSiteTexts(event),
    db.select().from(schema.images),
    db.select().from(schema.beverages),
    db.select().from(schema.plans),
    db.select().from(schema.planBeverages),
    db.select().from(schema.drinks).where(eq(schema.drinks.isHidden, false)),
    db.select().from(schema.galleryPhotos),
    db.select().from(schema.eventTypes),
  ])
  if (!isSeeded) return buildLanding(defaultContent)
  return buildLanding({ texts, images, beverages, plans, planBeverages, drinks, galleryPhotos, eventTypes })
}

/** The page never goes down with the database: it falls back to the default content, which is never cached. */
export async function readLandingOrDefault(event: H3Event): Promise<{ content: LandingContent, isFallback: boolean }> {
  try {
    return { content: await readLanding(event), isFallback: false }
  }
  catch (error) {
    console.error(`Landing content failed, showing the default one: ${error instanceof Error ? error.name : 'unknown error'}`)
    return { content: buildLanding(defaultContent), isFallback: true }
  }
}
