/** Keeps the rendered landing page, except when it shows the default content because the database failed. */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', async (response, { event }) => {
    const { pathname, search } = getRequestURL(event)
    if (pathname !== '/' || response.statusCode !== 200 || typeof response.body !== 'string') return
    const isFallback = getResponseHeader(event, 'cache-control') === 'no-store'
    if (isFallback) return
    Object.assign(response.headers ??= {}, LANDING_HEADERS)
    // The page carries its own address, so one opened from an ad would give the parameters of a visitor to all the others.
    if (!search) await writeCachedPage(event, response.body)
  })
})
