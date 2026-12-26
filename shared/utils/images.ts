import type { SiteImage } from '../types/content'

/** What an image is for, which sets how large it can get. */
export const imageKinds = ['photo', 'hero', 'bottle'] as const
export type ImageKind = typeof imageKinds[number]

/** Every image of the landing page exists in these widths, so the browser downloads only what it needs. */
const WIDTHS: Record<ImageKind, number[]> = {
  photo: [240, 640, 1200, 2000],
  hero: [960, 1440, 1920, 2688],
  bottle: [96, 192, 384, 768],
}

const QUALITY = 72

/** Widths for an image, which is never enlarged. The last one is the largest. */
export function getImageWidths(kind: ImageKind, originalWidth: number): number[] {
  const largest = Math.min(originalWidth, WIDTHS[kind].at(-1)!)
  // A size just below the largest would not save anything.
  return [...WIDTHS[kind].filter(width => width < largest * 0.9), largest]
}

type ImageFormat = 'avif' | 'webp'

/** Files that come with the site are resized at build time, and uploads were resized by the browser that sent them. */
export function getImageUrl(image: SiteImage, width: number, format: ImageFormat = 'webp'): string {
  return image.path ? `/_ipx/f_${format}&q_${QUALITY}&w_${width}${image.path}` : `/media/${image.id}/${width}`
}

/** Address of the smallest file with at least this width, or of the largest one. */
export function getImageUrlFor(image: SiteImage, minimumWidth: number): string {
  return getImageUrl(image, image.widths.find(width => width >= minimumWidth) ?? image.widths.at(-1)!)
}

function buildSrcset(image: SiteImage, format?: ImageFormat) {
  return image.widths.map(width => `${getImageUrl(image, width, format)} ${width}w`).join(', ')
}

export interface ImageSources {
  /** Better compression, only for the files that come with the site: browsers cannot write AVIF. */
  avif: string | undefined
  srcset: string
  fallback: string
}

export function getImageSources(image: SiteImage): ImageSources {
  return {
    avif: image.path ? buildSrcset(image, 'avif') : undefined,
    srcset: buildSrcset(image),
    fallback: getImageUrl(image, image.widths[Math.floor(image.widths.length / 2)]!),
  }
}

/** All the files of an image that comes with the site, for the build to generate. */
export function listGeneratedUrls(image: SiteImage): string[] {
  return image.widths.flatMap(width => [getImageUrl(image, width, 'avif'), getImageUrl(image, width, 'webp')])
}

/** As in CSS `object-position`. */
export function formatFocus({ focusX, focusY }: { focusX: number, focusY: number }): string {
  return `${focusX}% ${focusY}%`
}
