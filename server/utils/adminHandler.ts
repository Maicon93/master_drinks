import type { EventHandlerRequest, H3Event } from 'h3'

/** What the user gets when something breaks. Database errors carry the query parameters, so only the error type is logged. */
export function hideInternalError(event: H3Event, error: unknown) {
  if (isError(error)) return error
  console.error(`Admin ${event.method} failed: ${error instanceof Error ? error.name : 'unknown error'}`)
  return createError({ statusCode: 500, message: 'Não foi possível concluir. Tente de novo.' })
}

/**
 * Wraps every admin API route: checks access, forbids caching and keeps customer data out of the logs.
 * `isPublic` is only for signing in.
 */
export function defineAdminHandler<T>(handler: (event: H3Event<EventHandlerRequest>) => T | Promise<T>, { isPublic = false } = {}) {
  return defineEventHandler(async (event): Promise<Awaited<T>> => {
    setResponseHeader(event, 'cache-control', 'private, no-store')
    try {
      if (isPublic) requireSameOrigin(event)
      else await authorizeAdmin(event)
      return await handler(event)
    }
    catch (error) {
      throw hideInternalError(event, error)
    }
  })
}
