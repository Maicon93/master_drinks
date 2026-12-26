/** Answers with the page already rendered for the current version of the content, when there is one. */
export default defineEventHandler(async (event) => {
  if (event.method !== 'GET' || getRequestURL(event).pathname !== '/') return
  const html = await readCachedPage(event)
  if (html === undefined) return
  setResponseHeaders(event, { ...LANDING_HEADERS, 'x-landing-cache': 'hit' })
  return html
})
