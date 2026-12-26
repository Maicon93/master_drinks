/** Public: everything the landing page shows and nothing else. */
export default defineEventHandler(async (event) => {
  const { content, isFallback } = await readLandingOrDefault(event)
  setResponseHeader(event, 'cache-control', isFallback ? 'no-store' : 'public, max-age=0, must-revalidate')
  return content
})
