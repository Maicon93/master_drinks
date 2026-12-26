import type { D1Database, R2Bucket } from '@cloudflare/workers-types'
import type { H3Event } from 'h3'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from '../database/schema'

interface Bindings {
  DB: D1Database
  /** Private: signed contracts. */
  DOCUMENTS: R2Bucket
  /** Public: images of the landing page. */
  MEDIA: R2Bucket
}

export function useBindings(event: H3Event): Bindings {
  const bindings = (event.context.cloudflare as { env?: Partial<Bindings> } | undefined)?.env
  if (!bindings?.DB || !bindings.DOCUMENTS || !bindings.MEDIA) {
    throw createError({ statusCode: 500, message: 'Banco de dados indisponível.' })
  }
  return bindings as Bindings
}

export function useDb(event: H3Event) {
  return drizzle(useBindings(event).DB, { schema })
}
