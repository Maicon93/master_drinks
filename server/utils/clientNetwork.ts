import type { H3Event } from 'h3'

/** An IPv6 connection can use a new address for each attempt, so only the part that identifies the connection counts. */
export function getNetwork(address: string): string {
  return address.includes('.') ? address : address.split('::')[0]!.split(':').slice(0, 4).join(':')
}

export function getClientNetwork(event: H3Event): string {
  // Cloudflare writes the first one. In development `nuxt.config.ts` removes the second when the client sends it.
  return getNetwork(getRequestHeader(event, import.meta.dev ? 'x-forwarded-for' : 'cf-connecting-ip') ?? '')
}
