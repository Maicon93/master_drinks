import type { H3Event } from 'h3'
import { eq } from 'drizzle-orm'
import { settings } from '../database/schema'

export async function readSetting<Value>(event: H3Event, key: string): Promise<Value | null> {
  const row = await useDb(event).select().from(settings).where(eq(settings.key, key)).get()
  return row ? row.value as Value : null
}

/** Statement that stores a setting, to run on its own or in a batch. */
export function createSettingUpdate(event: H3Event, key: string, value: unknown) {
  const row = { value, updatedAt: new Date() }
  return useDb(event).insert(settings).values({ key, ...row }).onConflictDoUpdate({ target: settings.key, set: row })
}

export async function writeSetting(event: H3Event, key: string, value: unknown) {
  await createSettingUpdate(event, key, value)
}
