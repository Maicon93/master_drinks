import { eq } from 'drizzle-orm'
import { passwordChangeSchema } from '#shared/schemas/account'
import { users } from '../../database/schema'

export default defineAdminHandler(async (event) => {
  const session = await authorizeAdmin(event)
  const { userId } = session
  const { currentPassword, newPassword } = await readValidBody(event, passwordChangeSchema)
  await countAttempt(event, userId)
  const user = await useDb(event).select().from(users).where(eq(users.id, userId)).get()
  if (!user || !await verifyPassword(currentPassword, user.passwordHash)) {
    throw createError({ statusCode: 422, message: 'A senha atual está incorreta.' })
  }
  await replacePassword(event, session, await hashPassword(newPassword))
  await clearAttempts(event, userId)
  setResponseStatus(event, 204)
})
