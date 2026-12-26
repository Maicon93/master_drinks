import type { H3Event } from 'h3'

/*
 * The landing page is rendered on demand and kept in the Cloudflare cache under the version of its content.
 * Every change made in the admin sets a new version, so it shows up on the next visit without a new build.
 */

const VERSION_KEY = 'site.version'
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60

/** To run in the same batch as the change it announces. */
export function createVersionUpdate(event: H3Event) {
  return createSettingUpdate(event, VERSION_KEY, crypto.randomUUID())
}

/** Exists only in the Workers runtime. */
function getCache(): Cache | undefined {
  return (globalThis as { caches?: { default?: Cache } }).caches?.default
}

/** `null` when there is no cache or no database, and then the page is rendered as usual. */
async function getCacheKey(event: H3Event): Promise<string | null> {
  if (import.meta.dev || !getCache()) return null
  try {
    const version = await readSetting<string>(event, VERSION_KEY)
    return `https://landing.cache/${useRuntimeConfig().app.buildId}/${version ?? 'initial'}`
  }
  catch {
    return null
  }
}

export async function readCachedPage(event: H3Event): Promise<string | undefined> {
  const key = await getCacheKey(event)
  if (!key) return undefined
  // Read before rendering: a change made meanwhile gets another version, so old content never outlives it.
  event.context.landingCacheKey = key
  return (await getCache()?.match(key))?.text()
}

export async function writeCachedPage(event: H3Event, html: string) {
  const key = event.context.landingCacheKey as string | undefined
  if (!key) return
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${MAX_AGE_SECONDS}` }
  const writing = getCache()?.put(key, new Response(html, { headers })).catch(() => {})
  if (writing) event.waitUntil(writing)
}

/** Browsers always ask again, so nobody keeps an old version of the page. */
export const LANDING_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'public, max-age=0, must-revalidate',
}
