import type { ClientData } from '../schemas/client'
import type { BeverageData, DrinkData, EventTypeData, GalleryPhotoData, PlanData, SiteTexts } from '../schemas/content'
import type { EventData } from '../schemas/event'
import type { Bottle, SiteImage } from './content'

export interface EventSummary {
  id: string
  title: string
  date: string
  time: string | null
  venue: string | null
  city: string | null
  grossAmountCents: number | null
}

export interface EventDetails extends EventData {
  id: string
  contract: { fileName: string, size: number } | null
}

export interface AdminClient extends ClientData {
  id: string
  /** Newest first. */
  events: { id: string, title: string, date: string }[]
}

export interface MonthSummary {
  /** From 1 to 12. */
  month: number
  eventCount: number
  grossCents: number
  costsCents: number
  profitCents: number
}

export interface Dashboard {
  year: number
  years: number[]
  months: MonthSummary[]
  /** Events of the year still without a gross amount, which count as zero. */
  eventsWithoutAmount: number
  currentMonthEventCount: number
  upcoming: EventSummary[]
}

export interface AdminBeverage extends BeverageData {
  id: string
  /** The photo has no transparent background, so it shows up as a square. */
  isOpaque: boolean
  /** As the landing page shows it. */
  bottle: Bottle
  /** Names of the plans that use it, including as a gift. */
  planNames: string[]
}

export interface AdminPlan extends PlanData {
  id: string
  isCustom: boolean
}

export interface AdminDrink extends DrinkData {
  id: string
  image: SiteImage | null
}

export interface AdminGalleryPhoto extends GalleryPhotoData {
  id: string
  image: SiteImage
}

export interface AdminEventType extends EventTypeData {
  id: string
  image: SiteImage
}

export interface AdminSite {
  texts: SiteTexts
  heroImage: SiteImage | null
  /** Drinks on the menu that are not hidden, which the texts may mention. */
  drinkCount: number
}

export interface UploadedImage {
  image: SiteImage
  isOpaque: boolean
}
