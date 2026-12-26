import type { H3Event } from 'h3'
import { eq, lte, sql } from 'drizzle-orm'
import { loginAttempts } from '../database/schema'

const MAX_ATTEMPTS = 5
const PERIOD = 15 * 60 * 1000

/**
 * Counts an attempt before the password is checked, so many at once cannot slip through, and refuses it above the limit.
 * The block ends with the period in which it started: insisting does not extend it.
 */
export async function countAttempt(event: H3Event, who: string) {
  const db = useDb(event)
  const now = Date.now()
  const [, [attempt]] = await db.batch([
    db.delete(loginAttempts).where(lte(loginAttempts.expiresAt, new Date(now))),
    db.insert(loginAttempts).values({ key: hashKey(who), count: 1, expiresAt: new Date(now + PERIOD) })
      .onConflictDoUpdate({ target: loginAttempts.key, set: { count: sql`${loginAttempts.count} + 1` } }).returning(),
  ])
  const { count, expiresAt } = attempt!
  if (count <= MAX_ATTEMPTS) return
  const minutes = Math.ceil((expiresAt.getTime() - now) / 60_000)
  throw createError({ statusCode: 429, message: `Muitas tentativas. Espere ${minutes === 1 ? '1 minuto' : `${minutes} minutos`} e tente de novo.` })
}

export async function clearAttempts(event: H3Event, who: string) {
  await useDb(event).delete(loginAttempts).where(eq(loginAttempts.key, hashKey(who)))
}
