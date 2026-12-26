import type { H3Event } from 'h3'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lte, ne } from 'drizzle-orm'
import { sessions, users } from '../database/schema'

export interface AdminSession {
  tokenHash: string
  userId: string
  email: string
}

const DAY = 24 * 60 * 60 * 1000
const DURATION = 30 * DAY

// The prefix makes the browser refuse the cookie unless it is secure and belongs to this exact site.
const COOKIE = import.meta.dev ? 'master-drinks-session' : '__Host-session'
const cookieOptions = { httpOnly: true, secure: !import.meta.dev, sameSite: 'lax', path: '/' } as const

/** For random codes and keys. Passwords go through `hashPassword`. */
export function hashKey(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

function writeCookie(event: H3Event, token: string) {
  setCookie(event, COOKIE, token, { ...cookieOptions, maxAge: DURATION / 1000 })
}

/** The session of the request, if it is valid. Using it renews it, at most once a day. */
export async function findSession(event: H3Event): Promise<AdminSession | null> {
  const token = getCookie(event, COOKIE)
  if (!token) return null
  const db = useDb(event)
  const now = Date.now()
  const session = await db.select({ tokenHash: sessions.tokenHash, userId: users.id, email: users.email, expiresAt: sessions.expiresAt })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashKey(token)), gt(sessions.expiresAt, new Date(now)))).get()
  if (!session) return null
  const { expiresAt, ...found } = session
  if (expiresAt.getTime() < now + DURATION - DAY) {
    await db.update(sessions).set({ expiresAt: new Date(now + DURATION) }).where(eq(sessions.tokenHash, found.tokenHash))
    writeCookie(event, token)
  }
  return found
}

export async function startSession(event: H3Event, userId: string) {
  const db = useDb(event)
  const token = randomBytes(32).toString('base64url')
  const now = Date.now()
  await db.batch([
    db.delete(sessions).where(lte(sessions.expiresAt, new Date(now))),
    db.insert(sessions).values({ tokenHash: hashKey(token), userId, expiresAt: new Date(now + DURATION) }),
  ])
  writeCookie(event, token)
}

/** Stores the new password and ends the other sessions of the user, all at once. */
export async function replacePassword(event: H3Event, { userId, tokenHash }: AdminSession, passwordHash: string) {
  const db = useDb(event)
  await db.batch([
    db.update(users).set({ passwordHash }).where(eq(users.id, userId)),
    db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.tokenHash, tokenHash))),
  ])
}

export async function endSession(event: H3Event, session: AdminSession, { isEverywhere = false } = {}) {
  await useDb(event).delete(sessions).where(isEverywhere ? eq(sessions.userId, session.userId) : eq(sessions.tokenHash, session.tokenHash))
  deleteCookie(event, COOKIE, cookieOptions)
}
