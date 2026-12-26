/** Public: images uploaded for the landing page. Contracts live in another bucket, which this route cannot reach. */
export default defineEventHandler(async (event) => {
  const id = getValidId(event)
  const width = getRouterParam(event, 'width') ?? ''
  const file = /^\d{1,4}$/.test(width) ? await useBindings(event).MEDIA.get(getMediaKey(id, Number(width))) : null
  if (!file) throw createNotFoundError('Imagem não encontrada.')

  setResponseHeaders(event, {
    'content-type': file.httpMetadata?.contentType ?? 'application/octet-stream',
    // Every upload gets a new id, so a file never changes.
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  })
  return new Uint8Array(await file.arrayBuffer())
})
