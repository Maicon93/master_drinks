/*
 * Fills the local database with the default content of the site. Does nothing if that was already done.
 *   node scripts/seed-content.ts [folder]   uses another folder instead of `.wrangler/state`
 */
import type { D1Database } from '@cloudflare/workers-types'
import { drizzle } from 'drizzle-orm/d1'
import { getPlatformProxy } from 'wrangler'
import { seedDatabase } from '../server/content/seedDatabase.ts'
import * as schema from '../server/database/schema.ts'

const folder = process.argv[2]
const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>(folder ? { persist: { path: `${folder}/v3` } } : {})
try {
  const isFilled = await seedDatabase(drizzle(env.DB, { schema }))
  console.log(isFilled ? 'Added the default content of the site.' : 'The site already has content: nothing changed.')
}
finally {
  await dispose()
}
