import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { detectFileType, findVisibleArea } from '../../app/admin/images'
import { readImageInfo } from '../../server/utils/imageFile'
import { getImageUrl, getImageWidths } from '../../shared/utils/images'

const picture = sharp({ create: { width: 321, height: 123, channels: 4, background: '#f008' } })
const samples = {
  jpeg: await picture.clone().jpeg().toBuffer(),
  png: await picture.clone().png().toBuffer(),
  webp: await picture.clone().webp().toBuffer(),
}
const losslessWebp = await picture.clone().webp({ lossless: true }).toBuffer()

describe('getImageWidths', () => {
  it('never enlarges and always includes the largest size', () => {
    expect(getImageWidths('photo', 5000)).toEqual([240, 640, 1200, 2000])
    expect(getImageWidths('photo', 1000)).toEqual([240, 640, 1000])
    expect(getImageWidths('photo', 100)).toEqual([100])
  })

  it('skips a size too close to the largest', () => expect(getImageWidths('photo', 660)).toEqual([240, 660]))
})

it('serves uploads from the media route and site files from the generated images', () => {
  const image = { id: 'a', path: null, width: 640, height: 480, widths: [640] }
  expect(getImageUrl(image, 640)).toBe('/media/a/640')
  expect(getImageUrl({ ...image, path: '/images/a.jpg' }, 640)).toMatch(/^\/_ipx\/.+\/images\/a\.jpg$/)
})

describe('real type of a file', () => {
  it.each(Object.entries(samples))('recognizes %s', (type, file) => {
    expect(detectFileType(file)).toBe(type)
    expect(readImageInfo(file)).toEqual({ contentType: `image/${type}`, width: 321, height: 123 })
  })

  it('reads lossless WebP', () => expect(readImageInfo(losslessWebp)).toMatchObject({ width: 321, height: 123 }))

  it('recognizes HEIC, to explain what to do', () => expect(detectFileType(Buffer.from('\0\0\0\x18ftypheic'))).toBe('heic'))

  it.each(['<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>', '<!doctype html><script>alert(1)</script>', '%PDF-1.7 and some more text to be long enough', ''])('refuses %j', (text) => {
    expect(detectFileType(Buffer.from(text))).toBeNull()
    expect(readImageInfo(Buffer.from(text))).toBeNull()
  })

  it('refuses a truncated file', () => {
    expect(readImageInfo(samples.jpeg.subarray(0, 40))).toBeNull()
    expect(readImageInfo(samples.png.subarray(0, 20))).toBeNull()
  })
})

describe('findVisibleArea', () => {
  /** `#` is visible and `.` is transparent. */
  function find(rows: string[]) {
    const pixels = new Uint8ClampedArray([...rows.join('')].flatMap(pixel => [0, 0, 0, pixel === '#' ? 255 : 0]))
    return findVisibleArea(pixels, rows[0]!.length, rows.length)
  }

  it('trims the empty borders', () => {
    expect(find(['......', '..#...', '.###..', '......'])).toEqual({ x: 1, y: 1, width: 3, height: 2, isOpaque: false })
  })

  it('notices a background, even with empty borders', () => {
    expect(find(['....', '.##.', '.##.'])).toMatchObject({ isOpaque: true })
  })

  it('finds nothing in an empty image', () => expect(find(['...', '...'])).toBeNull())
})
