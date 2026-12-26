import type { UploadedImage } from '#shared/types/admin'
import { getImageWidths, imageKinds } from '#shared/utils/images'
import { images } from '../../../database/schema'

const MAX_BYTES = 12 * 1024 * 1024

/**
 * Receives one image already resized by the browser, one file for each width. Workers cannot resize images,
 * so the server checks the content of every file instead of trusting it.
 */
export default defineAdminHandler(async (event): Promise<UploadedImage> => {
  const parts = await readUpload(event, MAX_BYTES)
  const readField = (name: string) => parts.find(part => part.name === name)?.data.toString()
  const files = parts.filter(part => part.name === 'file')
    .map(({ data }) => ({ data, info: readImageInfo(data) }))
    .sort((a, b) => (a.info?.width ?? 0) - (b.info?.width ?? 0))

  const kind = imageKinds.find(value => value === readField('kind'))
  const largest = files.at(-1)?.info
  const widths = kind && largest ? getImageWidths(kind, largest.width) : []
  const isValid = largest && files.length === widths.length && files.every(({ info }, index) =>
    info?.contentType === largest.contentType
    && info.width === widths[index]
    && Math.abs(info.height - info.width * largest.height / largest.width) <= 2)
  // A JPEG has no transparency, so it can never be a bottle.
  if (!kind || !isValid || (kind === 'bottle' && largest.contentType === 'image/jpeg')) {
    throw createError({ statusCode: 422, message: 'Este arquivo não é uma imagem válida. Use JPG, PNG ou WebP.' })
  }

  await deleteUnusedImages(event)
  const id = crypto.randomUUID()
  const isOpaque = readField('isOpaque') === 'true'
  const { MEDIA } = useBindings(event)
  await Promise.all(files.map(({ data, info }) =>
    MEDIA.put(getMediaKey(id, info!.width), new Uint8Array(data), { httpMetadata: { contentType: info!.contentType } })))
  const row = await useDb(event).insert(images)
    .values({ id, kind, path: null, width: largest.width, height: largest.height, widths, isOpaque }).returning().get()
  setResponseStatus(event, 201)
  return { image: toSiteImage(row), isOpaque }
})
