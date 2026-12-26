const BASE = 'http://internal.invalid'

/** Page to open after signing in. Anything that is not a page of the admin becomes its first page. */
export function getAdminRedirect(value: unknown): string {
  if (typeof value !== 'string' || !URL.canParse(value, BASE)) return '/admin'
  // The parser reads the address as the browser does, so `//site`, `/\site` and hidden characters end up in another origin.
  const { origin, pathname, search, hash } = new URL(value, BASE)
  return origin === BASE && /^\/admin(\/|$)/.test(pathname) && !/^\/admin\/login\/?$/.test(pathname) ? pathname + search + hash : '/admin'
}
