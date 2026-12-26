import type { UploadedImage } from '#shared/types/admin'
import type { ImageKind } from '#shared/utils/images'
import { getImageWidths } from '#shared/utils/images'

const MAX_FILE_BYTES = 25 * 1024 * 1024
/** Enough for the largest size, without exhausting the memory of a phone. */
const MAX_WORKING_SIDE = 3000
const SMALL_PHOTO_WIDTH = 600
const SMALL_BOTTLE_HEIGHT = 400

/** Alpha, from 0 to 255, below which a pixel is considered empty. */
const EMPTY_ALPHA = 12
/** Even the squarest bottle leaves more than this empty around it. */
const MIN_EMPTY_SHARE = 0.05

/** A problem with the chosen file, in words for the user. */
export class ImageProblem extends Error {}

type FileType = 'jpeg' | 'png' | 'webp' | 'heic'

/** Looks at the content, because the name and the declared type can be wrong. */
export function detectFileType(bytes: Uint8Array): FileType | null {
  const text = String.fromCharCode(...bytes.subarray(0, 12))
  if (text.startsWith('\xFF\xD8\xFF')) return 'jpeg'
  if (text.startsWith('\x89PNG')) return 'png'
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return 'webp'
  if (/^.{4}ftyp(?:hei|hev|mif1|msf1)/s.test(text)) return 'heic'
  return null
}

function assertFileType(type: FileType | null, kind: ImageKind) {
  if (type === 'heic') throw new ImageProblem('Fotos HEIC, do iPhone, não abrem aqui. Salve como JPG e envie de novo.')
  if (!type) throw new ImageProblem(kind === 'bottle' ? 'Este arquivo não é uma imagem PNG ou WebP.' : 'Este arquivo não é uma foto JPG, PNG ou WebP.')
  if (kind === 'bottle' && type === 'jpeg') throw new ImageProblem('Fotos JPG sempre têm fundo. Envie a garrafa recortada, em PNG ou WebP.')
}

interface Area {
  x: number
  y: number
  width: number
  height: number
}

/** Finds the smallest area with everything that is visible, and whether it has empty space around the bottle. */
export function findVisibleArea(pixels: Uint8ClampedArray, width: number, height: number): Area & { isOpaque: boolean } | null {
  let [left, top, right, bottom] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3]! < EMPTY_ALPHA) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = y
    }
  }
  if (right < 0) return null

  const area = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 }
  let emptyCount = 0
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (pixels[(y * width + x) * 4 + 3]! < EMPTY_ALPHA) emptyCount++
    }
  }
  return { ...area, isOpaque: emptyCount / (area.width * area.height) < MIN_EMPTY_SHARE }
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new ImageProblem('Não foi possível preparar a imagem. Tente uma menor.')
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new ImageProblem('Não foi possível preparar a imagem. Tente uma menor.')),
    type,
    quality,
  ))
}

/** Safari cannot write WebP and answers with a PNG, which is too heavy for photos. */
async function encode(canvas: HTMLCanvasElement, kind: ImageKind) {
  const blob = await toBlob(canvas, 'image/webp', kind === 'bottle' ? 0.9 : 0.82)
  return blob.type === 'image/webp' || kind === 'bottle' ? blob : toBlob(canvas, 'image/jpeg', 0.82)
}

export interface PreparedUpload extends UploadedImage {
  /** Something the user should know, although the image was accepted. */
  warning: string | null
}

/**
 * Prepares an image in the browser and uploads it in every size the site needs, because the server cannot resize.
 * Drawing it again also removes hidden data, such as the place where a photo was taken.
 */
export async function uploadImage(file: File, kind: ImageKind): Promise<PreparedUpload> {
  if (file.size > MAX_FILE_BYTES) throw new ImageProblem('Arquivo grande demais. O limite é 25 MB.')
  assertFileType(detectFileType(new Uint8Array(await file.slice(0, 12).arrayBuffer())), kind)

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ImageProblem('Esta imagem está com defeito e não abre. Tente outra.')
  })
  const reduction = Math.min(1, MAX_WORKING_SIDE / Math.max(bitmap.width, bitmap.height))
  const source = createCanvas(Math.max(1, Math.round(bitmap.width * reduction)), Math.max(1, Math.round(bitmap.height * reduction)))
  if (kind !== 'bottle') {
    // Empty areas take the color of the site instead of turning black or white.
    source.context.fillStyle = '#0d0c0b'
    source.context.fillRect(0, 0, source.canvas.width, source.canvas.height)
  }
  source.context.drawImage(bitmap, 0, 0, source.canvas.width, source.canvas.height)
  bitmap.close()

  let area: Area = { x: 0, y: 0, width: source.canvas.width, height: source.canvas.height }
  let isOpaque = false
  if (kind === 'bottle') {
    const visible = findVisibleArea(source.context.getImageData(0, 0, area.width, area.height).data, area.width, area.height)
    if (!visible) throw new ImageProblem('Esta imagem está vazia: tudo nela é transparente.')
    isOpaque = visible.isOpaque
    area = visible
  }

  const body = new FormData()
  body.append('kind', kind)
  body.append('isOpaque', String(isOpaque))
  for (const width of getImageWidths(kind, area.width)) {
    const { canvas, context } = createCanvas(width, Math.max(1, Math.round(width * area.height / area.width)))
    context.drawImage(source.canvas, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height)
    body.append('file', await encode(canvas, kind), 'image')
  }
  const uploaded = await $fetch<UploadedImage>('/api/admin/images', { method: 'POST', body })
  const isSmall = kind === 'bottle' ? area.height < SMALL_BOTTLE_HEIGHT : area.width < SMALL_PHOTO_WIDTH
  return { ...uploaded, warning: isSmall ? 'Esta imagem é pequena e pode ficar embaçada no site. Se tiver uma maior, prefira ela.' : null }
}
