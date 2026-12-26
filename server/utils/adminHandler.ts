import type { EventHandlerRequest, H3Event } from 'h3'

/** Wraps every admin API route: checks access, forbids caching and keeps customer data out of the logs. */
export function defineAdminHandler<T>(handler: (event: H3Event<EventHandlerRequest>) => T | Promise<T>) {
  return defineEventHandler(async (event): Promise<Awaited<T>> => {
    authorizeAdmin(event)
    setResponseHeader(event, 'cache-control', 'private, no-store')
    try {
      return await handler(event)
    }
    catch (error) {
      if (isError(error)) throw error
      // Database errors carry the query parameters, so only the error type is logged.
      console.error(`Admin API ${event.method} failed: ${error instanceof Error ? error.name : 'unknown error'}`)
      throw createError({ statusCode: 500, message: 'Não foi possível concluir. Tente de novo.' })
    }
  })
}
