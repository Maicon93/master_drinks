export interface RequestOrigin {
  method: string
  host: string | undefined
  origin: string | undefined
  fetchSite: string | undefined
  /** Network address of who asks, written by the dev server in `x-forwarded-for`. */
  address: string | undefined
}

const LOCAL_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

function getHostname(host: string) {
  return URL.canParse(`http://${host}`) ? new URL(`http://${host}`).hostname : ''
}

/**
 * Accepts only pages opened on this computer. The address check keeps other devices out when the server is open to the
 * network, as with `nuxt dev --host`, because they can write any host they want. The host check stops DNS rebinding, and the origin
 * check stops other websites open in the same browser from sending changes to the local server.
 */
export function isLocalRequest({ method, host, origin, fetchSite, address }: RequestOrigin): boolean {
  if (!address || !LOCAL_ADDRESSES.has(address)) return false
  if (!host || !LOCAL_HOSTNAMES.has(getHostname(host))) return false
  if (method === 'GET' || method === 'HEAD') return true
  if (fetchSite && fetchSite !== 'same-origin') return false
  return !origin || (URL.canParse(origin) && new URL(origin).host === host)
}
