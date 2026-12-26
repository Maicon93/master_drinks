import type { H3Event } from 'h3'
import { isLocalRequest } from './localRequest'

/**
 * The single place that decides who may use the admin. Every admin page and API route goes through it.
 *
 * Until there is a real login, the admin exists only in local development: `import.meta.dev` is
 * replaced by `false` at build time, so a production build always denies access.
 *
 * To publish the admin, validate the Cloudflare Access token here: check the signature of the
 * `Cf-Access-Jwt-Assertion` header against the team's public keys, plus its audience and expiration.
 */
export function authorizeAdmin(event: H3Event): void {
  const isAllowed = import.meta.dev && isLocalRequest({
    method: event.method,
    host: getRequestHeader(event, 'host'),
    origin: getRequestHeader(event, 'origin'),
    fetchSite: getRequestHeader(event, 'sec-fetch-site'),
    // `nuxt.config.ts` removes the one sent by the client, so this one is true.
    address: getRequestHeader(event, 'x-forwarded-for'),
  })
  if (!isAllowed) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'A administração não está disponível aqui.' })
  }
}
