import { eq } from 'drizzle-orm'
import { loginSchema } from '#shared/schemas/account'
import { users } from '../../database/schema'

export default defineAdminHandler(async (event) => {
  const { email, password } = await readValidBody(event, loginSchema)
  // The address is part of the count, so an attack from elsewhere never locks the owner out.
  const who = `${email} ${getClientNetwork(event)}`
  await countAttempt(event, who)

  const user = await useDb(event).select().from(users).where(eq(users.email, email)).get()
  const isCorrect = await verifyPassword(password, user?.passwordHash ?? UNKNOWN_USER_HASH)
  if (!user || !isCorrect) throw createError({ statusCode: 401, message: 'E-mail ou senha incorretos.' })
  await Promise.all([startSession(event, user.id), clearAttempts(event, who)])
  setResponseStatus(event, 204)
}, { isPublic: true })
