/** Blocks the admin without a session: pages lead to the login. API routes are also checked one by one by `defineAdminHandler`. */
export default defineEventHandler(async (event) => {
  const { pathname, search } = getRequestURL(event)
  const path = pathname.toLowerCase().replace(/\/{2,}/g, '/').replace(/\/$/, '')
  if (!/^\/(api\/)?admin(\/|$)/.test(path)) return
  setResponseHeaders(event, { 'cache-control': 'private, no-store', 'content-security-policy': 'frame-ancestors \'none\'' })
  if (path === '/admin/login' || path === '/api/admin/login') return
  try {
    await authorizeAdmin(event)
  }
  catch (error) {
    if (path.startsWith('/api/') || !isError(error) || error.statusCode !== 401) throw hideInternalError(event, error)
    return sendRedirect(event, `/admin/login?next=${encodeURIComponent(pathname + search)}`)
  }
})
