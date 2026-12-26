import type { H3Event } from 'h3'

/** Refuses changes sent by other sites. Browsers always say where a change comes from. */
export function requireSameOrigin(event: H3Event): void {
  if (event.method === 'GET' || event.method === 'HEAD') return
  const origin = getRequestHeader(event, 'origin')
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== getRequestHeader(event, 'host')) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Este pedido não veio da administração.' })
  }
}

/**
 * The single place that decides who may use the admin. Every admin page and API route goes through it, in development
 * and in production: only a valid session gets in.
 */
export async function authorizeAdmin(event: H3Event): Promise<AdminSession> {
  requireSameOrigin(event)
  // The middleware and the route both ask, and the answer is the same for the whole request.
  const session: AdminSession | null = event.context.adminSession ??= await findSession(event)
  if (!session) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Sua sessão terminou. Atualize a página para entrar de novo.' })
  }
  return session
}
