import type { GlassType } from '../schemas/content'

/** Everything the public landing page shows. Nothing else may be added here without being safe for anyone to read. */
export interface LandingContent {
  seo: { title: string, description: string }
  hero: { title: string, text: string, buttonLabel: string, photo: Photo }
  drinks: { title: string, text: string, items: Drink[] }
  gallery: { title: string, photos: GalleryPhoto[] }
  eventTypes: { title: string, items: EventType[] }
  quote: { title: string, plans: Plan[] }
  contact: Contact
}

export interface Contact {
  /** Digits only, with country and area code, as wa.me expects. */
  whatsappNumber: string
  whatsappLabel: string
  instagramLabel: string
  instagramUrl: string
}

export interface SiteImage {
  id: string
  /** Public address of a file that comes with the site. `null` for images uploaded in the admin. */
  path: string | null
  /** Size of the largest version, in pixels. */
  width: number
  height: number
  /** Available widths, from the smallest to the largest. */
  widths: number[]
}

export interface Photo {
  image: SiteImage
  alt: string
  /** Part to keep when the photo is cropped, as in CSS `object-position`: `50% 20%`. */
  focus: string
}

export type { GlassType }

export interface Drink {
  id: string
  name: string
  style: string
  ingredients: string[]
  /** Drawing shown while the drink has no photo. */
  glass: GlassType
  photo: Photo | null
  /** The artwork of the photo already carries the name and the style. */
  isNameOnPhoto: boolean
}

export interface GalleryPhoto extends Photo {
  id: string
  caption: string | null
}

export interface EventType {
  id: string
  name: string
  /** Completes "Quero um orçamento para" in the WhatsApp message, with its article: `um casamento`. */
  inMessage: string
  photo: Photo
}

export interface Bottle {
  id: string
  name: string
  alt: string
  /** Transparent, trimmed to the bottle. */
  image: SiteImage
  /** Heights compared to the other bottles, in the front and on the shelf behind. */
  frontScale: number
  backScale: number
}

export interface Plan {
  id: string
  name: string
  /** In cents. `null` when it is only given on request. */
  price: number | null
  /** Number of guests covered by the price. */
  maxGuests: number | null
  /** Hours of service in a row covered by the price. */
  maxHours: number | null
  bottles: Bottle[]
  /** Everything else that is included. */
  items: string[]
  /** Text of the plan whose drinks the client picks. */
  description: string | null
  /** Gift that comes with the plan. */
  courtesy: { text: string, bottle: Bottle | null } | null
  isFeatured: boolean
  /** The client picks the drinks instead of getting a list of items. */
  isCustom: boolean
}
