/** Blocks the admin pages. API routes are also checked one by one by `defineAdminHandler`. */
export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname.toLowerCase().replace(/\/{2,}/g, '/')
  if (/^\/(api\/)?admin(\/|$)/.test(path)) authorizeAdmin(event)
})
