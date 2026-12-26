import type { GlassType } from '../../shared/schemas/content'
import type { BottleHeight } from '../../shared/utils/bottles'
import type { ImageKind } from '../../shared/utils/images'
import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()).$onUpdateFn(() => new Date()),
}

export const clients = sqliteTable('clients', {
  id: text('id').primaryKey(),
  kind: text('kind').$type<'person' | 'company'>().notNull(),
  /** Name of the person or legal name of the company. */
  name: text('name').notNull(),
  /** CPF or CNPJ without punctuation. */
  document: text('document'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  representativeName: text('representative_name'),
  representativeDocument: text('representative_document'),
  /** Digits only. */
  phone: text('phone'),
  email: text('email'),
  notes: text('notes'),
  isSample: integer('is_sample', { mode: 'boolean' }).notNull().default(false),
  ...timestamps,
})

export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  /** Wall-clock date in Sao Paulo, `YYYY-MM-DD`. Never converted, so it cannot shift with time zones. */
  date: text('date').notNull(),
  /** Wall-clock time in Sao Paulo, `HH:mm`. */
  time: text('time'),
  venue: text('venue'),
  /** Money is always stored as whole cents. */
  grossAmountCents: integer('gross_amount_cents'),
  guestCount: integer('guest_count'),
  durationMinutes: integer('duration_minutes'),
  /** Deleting a client never deletes an event. */
  clientId: text('client_id').references(() => clients.id, { onDelete: 'set null' }),
  drinks: text('drinks', { mode: 'json' }).$type<string[]>().notNull().default([]),
  bartenderCount: integer('bartender_count'),
  waiterCount: integer('waiter_count'),
  hasDraftBeer: integer('has_draft_beer', { mode: 'boolean' }).notNull().default(false),
  paymentTerms: text('payment_terms'),
  city: text('city'),
  state: text('state'),
  address: text('address'),
  /** Key in the private DOCUMENTS bucket. It never leaves the server. */
  contractKey: text('contract_key'),
  contractFileName: text('contract_file_name'),
  contractSize: integer('contract_size'),
  isSample: integer('is_sample', { mode: 'boolean' }).notNull().default(false),
  ...timestamps,
}, table => [index('events_date_index').on(table.date), index('events_client_index').on(table.clientId)])

export const eventCosts = sqliteTable('event_costs', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  amountCents: integer('amount_cents').notNull(),
  position: integer('position').notNull(),
}, table => [index('event_costs_event_index').on(table.eventId)])

/** People who may use the admin. They are created from the terminal, never by the site. */
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  /** Lowercase. */
  email: text('email').notNull().unique(),
  /** Written by `server/utils/password.ts`, with its salt and cost. */
  passwordHash: text('password_hash').notNull(),
  ...timestamps,
})

export const sessions = sqliteTable('sessions', {
  /** Hash of the code in the cookie, so reading the database is not enough to get in. */
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

/** Password attempts in the current period. */
export const loginAttempts = sqliteTable('login_attempts', {
  /** Hash of what is being limited, such as the e-mail and the address of who is trying. */
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

/** Documents edited as a whole, such as the contract template and the texts of each part of the site. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).$type<unknown>().notNull(),
  updatedAt: timestamps.updatedAt,
})

/*
 * Content of the landing page. It is all public: nothing about customers belongs in the tables below.
 */

export const images = sqliteTable('images', {
  id: text('id').primaryKey(),
  kind: text('kind').$type<ImageKind>().notNull(),
  /** Public address of a file that comes with the site. Uploads have none and live in the MEDIA bucket. */
  path: text('path'),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  widths: text('widths', { mode: 'json' }).$type<number[]>().notNull(),
  /** A bottle whose background is not transparent, which shows up as a square. */
  isOpaque: integer('is_opaque', { mode: 'boolean' }).notNull().default(false),
  createdAt: timestamps.createdAt,
})

/** Part of the photo to keep when it is cropped, as percentages from the top left corner. */
const focus = {
  focusX: integer('focus_x').notNull().default(50),
  focusY: integer('focus_y').notNull().default(50),
}

export const beverages = sqliteTable('beverages', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  alt: text('alt'),
  imageId: text('image_id').notNull().references(() => images.id),
  height: text('height').$type<BottleHeight>().notNull().default('regular'),
  /** Fine adjustment of each photo, made by hand for the bottles that come with the site. */
  frontScale: real('front_scale').notNull(),
  backScale: real('back_scale').notNull(),
  ...timestamps,
})

export const plans = sqliteTable('plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** `null` when the price is only given on request. */
  priceCents: integer('price_cents'),
  maxGuests: integer('max_guests'),
  maxHours: integer('max_hours'),
  items: text('items', { mode: 'json' }).$type<string[]>().notNull(),
  description: text('description'),
  courtesy: text('courtesy'),
  courtesyBeverageId: text('courtesy_beverage_id').references(() => beverages.id, { onDelete: 'set null' }),
  isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
  isHidden: integer('is_hidden', { mode: 'boolean' }).notNull().default(false),
  /** The client picks the drinks from the menu. */
  isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(false),
  position: integer('position').notNull(),
  ...timestamps,
})

export const planBeverages = sqliteTable('plan_beverages', {
  planId: text('plan_id').notNull().references(() => plans.id, { onDelete: 'cascade' }),
  beverageId: text('beverage_id').notNull().references(() => beverages.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
}, table => [primaryKey({ columns: [table.planId, table.beverageId] })])

export const drinks = sqliteTable('drinks', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  style: text('style').notNull(),
  ingredients: text('ingredients', { mode: 'json' }).$type<string[]>().notNull(),
  glass: text('glass').$type<GlassType>().notNull(),
  imageId: text('image_id').references(() => images.id),
  isNameOnPhoto: integer('is_name_on_photo', { mode: 'boolean' }).notNull().default(false),
  ...focus,
  isHidden: integer('is_hidden', { mode: 'boolean' }).notNull().default(false),
  position: integer('position').notNull(),
  ...timestamps,
})

export const galleryPhotos = sqliteTable('gallery_photos', {
  id: text('id').primaryKey(),
  imageId: text('image_id').notNull().references(() => images.id),
  alt: text('alt').notNull(),
  caption: text('caption'),
  ...focus,
  position: integer('position').notNull(),
  ...timestamps,
})

export const eventTypes = sqliteTable('event_types', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  inMessage: text('in_message').notNull(),
  imageId: text('image_id').notNull().references(() => images.id),
  alt: text('alt').notNull(),
  ...focus,
  position: integer('position').notNull(),
  ...timestamps,
})
