/*
 * Made-up events to try the admin with, in the local database only.
 *   node scripts/sample-events.ts add     replaces the previous sample events
 *   node scripts/sample-events.ts clear   removes them, along with their contracts
 */
import type { D1Database, R2Bucket } from '@cloudflare/workers-types'
import { and, eq, notExists } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { getPlatformProxy } from 'wrangler'
import * as schema from '../server/database/schema.ts'
import { getToday } from '../shared/utils/dates.ts'
import { sampleEvents } from './sampleEvents.ts'

const { env, dispose } = await getPlatformProxy<{ DB: D1Database, DOCUMENTS: R2Bucket }>()
const db = drizzle(env.DB, { schema })

async function clear() {
  const removed = await db.delete(schema.events).where(eq(schema.events.isSample, true)).returning()
  // A sample client that the user chose for a real event stays.
  const theirEvents = db.select().from(schema.events).where(eq(schema.events.clientId, schema.clients.id))
  await db.delete(schema.clients).where(and(eq(schema.clients.isSample, true), notExists(theirEvents)))
  const contractKeys = removed.flatMap(event => event.contractKey ?? [])
  if (contractKeys.length) await env.DOCUMENTS.delete(contractKeys)
  console.log(`Removed ${removed.length} sample events.`)
}

function addDays(isoDate: string, days: number) {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
}

async function add() {
  await clear()
  for (const { daysFromToday, costs = [], client, ...event } of sampleEvents) {
    const id = crypto.randomUUID()
    const clientId = client ? crypto.randomUUID() : null
    if (client && clientId) await db.insert(schema.clients).values({ ...client, id: clientId, isSample: true })
    await db.insert(schema.events).values({ ...event, id, clientId, date: addDays(getToday(), daysFromToday), isSample: true })
    if (costs.length) {
      await db.insert(schema.eventCosts).values(costs.map((cost, position) => ({ ...cost, id: crypto.randomUUID(), eventId: id, position })))
    }
  }
  console.log(`Added ${sampleEvents.length} sample events.`)
}

try {
  if (process.argv[2] === 'add') await add()
  else if (process.argv[2] === 'clear') await clear()
  else throw new Error('Use "add" or "clear".')
}
finally {
  await dispose()
}
